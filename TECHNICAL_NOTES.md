# PennyWise — Technical Notes

## 1. Next.js 16 App Router Architecture
- **Version:** Next.js `16.5.0` with React `19.3.1`.
- **`proxy.ts` (replaces `middleware.ts`):**
  - Root [proxy.ts](proxy.ts) delegates to `updateSession()` in [lib/supabase/proxy.ts](lib/supabase/proxy.ts).
  - `proxy.ts` is used strictly for **session cookie refresh and optimistic redirects**. It is **not** treated as the sole authorization boundary.
- **`cacheComponents: true` (in `next.config.ts`):**
  - Any Server Component that reads request-time APIs (`cookies()`, `headers()`, `searchParams`) must be wrapped in a `<Suspense>` boundary; otherwise `next build` will fail prerender validation.
  - Reusable server data queries that depend on user identity should extract `user.id` via the DAL (`requireUser()`) and pass `userId` as an argument into `'use cache'` functions tagged with `cacheTag(...)`, or use `'use cache: private'` where appropriate.

---

## 2. Authentication & Authorization (Defense in Depth)
- **Server-Side DAL (`lib/auth/dal.ts`):**
  - Protected with `import "server-only"` so it can never be bundled into Client Components.
  - Uses React `cache()` for per-request deduplication during RSC render passes.
  - Exposes:
    - `getOptionalUser()` — returns `{ id, email } | null` without redirecting.
    - `requireUser()` — verifies session and redirects to `/auth/login` when unauthenticated (for Server Components & Server Actions).
    - `verifyApiUser()` — returns `{ id, email } | null` without redirecting (for API Route Handlers that must respond with HTTP `401`).
- **Open-Redirect Protection (`lib/auth/redirects.ts`):**
  - `sanitizeRedirectPath()` validates `next` parameters (used in `/auth/confirm`) to allow only same-origin relative paths starting with a single `/` and reject `//`, `\`, external origins, or control characters.
- **Router Cache Refresh:**
  - Client auth mutations (`LoginForm`, `UpdatePasswordForm`, `LogoutButton`) call `router.refresh()` alongside `router.push(...)` so Server Components immediately reflect updated session cookies.

---

## 3. INR & Paise (`BIGINT`) Arithmetic Rules
- All monetary values in database tables and domain objects use integer **paise** (`amount_paise`, `limit_paise`, `BIGINT`).
- **Never** convert user-entered rupees via `Math.round(parseFloat(input) * 100)` alone if avoidable — parse decimal strings deterministically (split on `.`, pad fractional digits to 2 places) to avoid IEEE-754 float edge cases.
- Format display values using `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })`.

---

## 4. CSV Export Security (Planned for Phase 4/5)
- Always serialize with UTF-8 BOM (`\uFEFF`) if Excel compatibility is desired, RFC-4180 quoting, and **spreadsheet formula-injection mitigation**: prefix any cell value starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a leading single quote (`'`).
- Enforce `verifyApiUser()` + user-scoped queries on `/api/exports/transactions`.

---

## 5. Git & Environment Hygiene
- Git repository is initialized directly inside `c:\Users\hp\OneDrive\Desktop\pennywise` (`main` branch), isolated from any parent directory.
- `.env.local` is ignored via `.gitignore` (`.env*.local`) and must never be committed or printed.
- Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are currently configured; no service-role keys exist in client-accessible env files.

---

## 6. Build, Lint & Node.js Environment Notes
- **ESLint (`npm run lint`):** `eslint.config.mjs` explicitly ignores `.next/**`, `out/**`, `build/**`, `next-env.d.ts`, and `node_modules/**`. `tailwind.config.ts` uses an ESM `import tailwindcssAnimate from "tailwindcss-animate"` instead of `require(...)`.
- **Production Build (`npm run build`):**
  - Run `npm run build` in a normal Windows shell (outside restricted sandboxes). Restricted sandboxes block `fonts.googleapis.com` (`next/font/google`) and child-process loopback TCP (`connect EACCES 127.0.0.1:<port>` for Turbopack PostCSS workers) or `mkdir` (`EPERM`).
  - Do **not** set `experimental.turbopackPluginRuntimeStrategy: 'workerThreads'` on this machine's Node.js `v26.14.0`: per Next.js `16.5.0` docs, on Node.js `>= 24.13.1` Next.js falls back to `'childProcesses'` due to `nodejs/node#65100` (worker-thread teardown crash with native addons).
  - If a local environment ever restricts Turbopack child-process sockets, `npx next build --webpack` is a safe fallback without changing `next.config.ts`.

