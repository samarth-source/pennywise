# PennyWise — Technical Notes

## 1. Next.js 16 App Router Architecture
- **Version:** Next.js `16.5.0` with React `19.3.1` and TypeScript `^5`.
- **`proxy.ts` (replaces `middleware.ts`):**
  - Root [proxy.ts](proxy.ts) delegates to `updateSession()` in [lib/supabase/proxy.ts](lib/supabase/proxy.ts).
  - `proxy.ts` handles **session cookie refresh and optimistic unauthenticated redirects** (to `/auth/login`). It is **not** the sole authorization boundary.
- **`cacheComponents: true` (in `next.config.ts`):**
  - Any Server Component that reads request-time APIs (`cookies()`, `headers()`, `searchParams`) must sit inside a `<Suspense>` boundary; otherwise `next build` fails prerender validation.
  - Every `(app)` page and layout (`app/(app)/layout.tsx` and each route `page.tsx`) wraps its `requireUser()` call inside `<Suspense>`.

---

## 2. Authentication & Authorization (Defense in Depth)
- **Server-Side DAL (`lib/auth/dal.ts`):**
  - Guarded with `import "server-only"` so it cannot be bundled into Client Components.
  - Uses React `cache()` for per-render deduplication:
    - `getOptionalUser()` — verifies JWT claims via `supabase.auth.getClaims()` and returns `{ id, email, role } | null`.
    - `requireUser()` — redirects to `/auth/login` when unauthenticated (used by all `(app)` Server Components and `/protected`).
    - `verifyApiUser()` — returns `AuthUser | null` without redirecting (for future API Route Handlers returning HTTP `401`).
- **Open-Redirect Protection (`lib/auth/redirects.ts`):**
  - `DEFAULT_AUTH_REDIRECT` is `"/dashboard"`.
  - `sanitizeRedirectPath()` validates `next` parameters (used in `/auth/confirm`) to allow only same-origin relative paths starting with a single `/` and reject `//`, `\`, external origins, or control characters.
- **Router Cache Refresh:**
  - `LoginForm`, `UpdatePasswordForm`, and `LogoutButton` / `UserMenu` call `router.refresh()` alongside `router.push(...)` so Server Components reflect updated auth cookies immediately.

---

## 3. Mock Finance Data & Shared Session State Architecture
- **Pure Calculation Selectors (`lib/data/finance-selectors.ts`):**
  - Single source of truth for all financial calculations (`deriveDashboardData`, `deriveTransactions`, `deriveCategoriesWithStats`, `deriveBudgetsWithProgress`, `deriveRecurringRules`, `deriveReportsData`).
- **Repository Layer (`lib/data/finance-repository.ts`):**
  - Exposes async, `userId`-scoped functions (`getDashboardData`, `getTransactions`, `getCategories`, `getBudgets`, `getRecurringRules`, `getReportsData`, `getUserPreferences`) backed by `MOCK_*` data in `lib/data/mock-finance-data.ts`.
  - Keeping `userId` on all repository signatures allows swapping mock data for Supabase queries in Phase 3 without changing page contracts.
- **Shared Client Session State (`components/providers/mock-finance-provider.tsx`):**
  - Wraps `(app)` routes inside `app/(app)/layout.tsx`.
  - Holds an in-memory `FinanceStateSnapshot` for the active browser session and delegates all derived views to `lib/data/finance-selectors.ts`.
  - Any CRUD or reassignment change on `/transactions`, `/budgets`, `/categories`, `/recurring`, or `/settings` immediately reconciles `/dashboard` and `/reports`.
  - **Persistence Limitation:** All finance mutations exist only in React state for the active browser tab session and reset on full page reload (or via the `"Reset sample data"` button).

---

## 4. INR & Paise (`BIGINT`) Arithmetic Rules
- All monetary values in domain types, mock data, and planned database tables use integer **paise** (`amountPaise` / `amount_paise`, `limitPaise` / `limit_paise`), where `₹1.00 = 100 paise`.
- `lib/format/currency.ts` enforces `Number.isSafeInteger` via `assertSafePaise()`, `sumPaise()`, and `subtractPaise()`.
- `formatINR()` formats Indian grouping (`en-IN`, e.g. `₹1,25,000.00`) using integer division/modulo rather than floating-point division.
- `formatPaiseDecimal()` formats plain decimal strings (`"145000.00"`) for CSV export and form inputs.
- `parseRupeesToPaise()` parses rupee strings deterministically by splitting on `.` and padding fractional digits to 2 places without `parseFloat`.

---

## 5. CSV Export Security (`lib/format/csv.ts`)
- `buildTransactionsCsv()` generates UTF-8 BOM (`\uFEFF`) + CRLF CSV output with RFC-4180 quoting (`escapeCsvCell()`).
- Mitigates spreadsheet formula injection by prefixing values starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'`.
- Currently downloaded client-side from `/reports`; in the database phase, server-side `GET /api/exports/transactions` will enforce `verifyApiUser()` and Postgres RLS.

---

## 6. Local Development, Checks & Environment Notes

### Running Locally
1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
2. Install dependencies: `npm install`
3. Start development server: `npm run dev` (runs on `http://localhost:3000`).

### Verification Commands
- **TypeScript check:** `npx tsc --noEmit`
- **ESLint check:** `npm run lint` (runs `eslint .`; `eslint.config.mjs` ignores `.next/**`, `out/**`, `build/**`, `next-env.d.ts`, `node_modules/**`, and `tailwind.config.ts` uses ESM `import`).
- **Production build:** `npm run build`
  - Run `npm run build` in a normal shell outside restricted sandboxes (sandboxes block `fonts.googleapis.com` for `next/font/google` and Turbopack child-process loopback TCP sockets).
  - Do **not** set `experimental.turbopackPluginRuntimeStrategy: 'workerThreads'` on Node.js `v26.14.0` (`>= 24.13.1`); Next.js `16.5.0` falls back to `'childProcesses'` due to `nodejs/node#65100`.
  - If an environment restricts Turbopack child-process sockets, `npx next build --webpack` is a safe fallback without changing `next.config.ts`.

### Git & Environment Hygiene
- Isolated Git repository initialized directly inside `pennywise/` (`main` branch).
- `.env.local` is ignored by `.gitignore` (`.env*.local`) and must never be committed or printed.
