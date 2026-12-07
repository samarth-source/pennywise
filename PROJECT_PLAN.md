# PennyWise — Project Plan

## 1. Overview
**PennyWise** is a full-stack personal finance management application built with Next.js App Router, TypeScript, Tailwind CSS, and Supabase. It helps users track income and expenses, organize categories, manage monthly budgets, monitor spending analytics, export financial reports to CSV, and automate recurring transactions.

---

## 2. Core Architectural Decisions

| Area | Decision | Rationale |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.5.0` App Router | Preserves modern RSC, Server Actions, Route Handlers, `proxy.ts`, and `cacheComponents: true`. |
| **Auth & Session** | Supabase Auth (`@supabase/ssr`) + `proxy.ts` + Server DAL | Retains existing cookie-based auth while enforcing server-side verification close to data access (`lib/auth/dal.ts`). |
| **Default Currency** | `INR` (Indian Rupees, `₹`) | Tailored formatting (`en-IN`) and default user profile settings. |
| **Monetary Storage** | `BIGINT` in paise (`amount_paise`, `limit_paise`) | Eliminates floating-point precision errors in sums, budgets, and reports (`₹1.00 = 100 paise`). |
| **DB Migrations** | Supabase SQL Editor (initially) | SQL schema documented in `DATABASE_SCHEMA.md` and applied manually in Supabase SQL Editor when moving past mock data. |
| **UI Development** | Mock-data-first frontend | Build and validate all UI workflows cleanly with typed mock repositories before wiring live Supabase queries. |

---

## 3. Phased Implementation Roadmap

### Phase 1: Foundation & Project Hygiene *(Current Phase)*
- Initialize an isolated Git repository inside the `pennywise/` directory.
- Verify `.gitignore` and environment file protection (`.env.local` ignored; no secrets committed).
- Update application branding and metadata to PennyWise.
- Harden auth redirect validation (`lib/auth/redirects.ts` + `/auth/confirm`) and client router refresh behavior after login/logout/password update.
- Implement server-side Data Access Layer (`lib/auth/dal.ts`) with `server-only`.
- Author project documentation (`PROJECT_PLAN.md`, `DATABASE_SCHEMA.md`, `FEATURE_STATUS.md`, `TECHNICAL_NOTES.md`).

### Phase 2: App Shell, Currency Utilities & Mock Data Layer
- Create `(app)` route group shell (responsive sidebar/navigation, topbar, user menu, theme switcher) and update post-auth redirect target from `/protected` to `/dashboard`.
- Implement INR paise formatting/parsing helpers (`lib/format/currency.ts`) and date range helpers (`lib/format/dates.ts`).
- Build typed domain models and mock data stores for transactions, categories, budgets, and recurring rules.
- Build `/dashboard` overview with KPI cards, recent transactions, and budget health summary using mock data.

### Phase 3: Categories & Income/Expense Transactions (Mock Data)
- Build `/categories` management (create/edit/archive income and expense categories with icons & colors).
- Build `/transactions` ledger with search, type/category/date-range filters, pagination, and add/edit/delete dialogs.

### Phase 4: Monthly Budgets, Analytics & Recurring Rules (Mock Data)
- Build `/budgets` monthly category allocation and progress tracking (warnings at 80% / 100%).
- Build `/recurring` rules management and deterministic recurrence preview/trigger logic.
- Build `/reports` spending analytics charts (monthly cashflow, category breakdown, savings rate) and RFC-4180 CSV export preview/download.

### Phase 5: Database Setup & Live Supabase Integration
- Apply SQL schema and RLS policies from `DATABASE_SCHEMA.md` in the Supabase SQL Editor.
- Generate/maintain `lib/supabase/types.ts` and implement Server Actions + Zod validation.
- Swap mock repositories for RLS-protected Supabase queries and tagged cache invalidation.
- Enable `GET /api/exports/transactions` CSV export backed by live filtered user data.

### Phase 6: Hardening, Verification & Polish
- End-to-end testing of auth, RLS isolation, paise arithmetic, recurring idempotency, and CSV export escaping.
- Accessibility, responsive layout, empty/error states, and production build checks.
