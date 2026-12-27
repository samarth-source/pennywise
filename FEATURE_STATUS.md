# PennyWise — Feature Status Tracker

Last updated: Phase 3 — Milestone 3.3 (Categories, Transactions & Budgets Live on Supabase Postgres)

| Feature / Module | Status | Route(s) / Location | Data Mode | Notes & Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **Git & Env Hygiene** | Complete | `.git/`, `.gitignore`, `.env.example` | N/A | Isolated Git repo on `main`; `.env.local` ignored; no secrets committed. |
| **Authentication & DAL** | Complete (Live) | `app/auth/*`, `proxy.ts`, `lib/auth/dal.ts`, `lib/auth/redirects.ts` | Live Supabase Auth | Email/password sign-up, login, reset/update password, OTP confirm redirect validation, `requireUser()` DAL. |
| **Responsive App Shell** | Complete | `app/(app)/layout.tsx`, `components/layout/*` | Live Auth + Theme | Collapsible desktop sidebar with tooltips, mobile `Sheet` drawer, INR indicator, `ThemeSwitcher`, `UserMenu`. |
| **Supabase DB Schema & Types** | Complete (Applied) | `supabase/migrations/0001_initial_schema.sql`, `lib/supabase/types.ts`, `lib/validation/finance.ts` | Live Postgres 17.12 | Tables, composite FKs, RLS policies, onboarding trigger, RPCs, and Zod schemas active. |
| **Transaction Categories** | Complete (Live) | `/categories`, `features/categories/actions.ts` | Live Supabase + RLS | Server-rendered via `getLiveCategoriesPageData()`; CRUD Server Actions + `reassign_and_delete_category` RPC with explicit budget conflict resolution. |
| **Income & Expense Tracking** | Complete (Live) | `/transactions`, `features/transactions/actions.ts` | Live Supabase + RLS | Server-rendered via `getLiveTransactionsPageData()`; search, filters, sorting, and Zod-validated Add/Edit/Delete Server Actions. |
| **Monthly Budgets** | Complete (Live) | `/budgets`, `features/budgets/actions.ts` | Live Supabase + RLS | Server-rendered via `getLiveBudgetsPageData()`; month selector, spent-vs-limit progress, ≥80% warning / >100% exceeded alerts, and Upsert/Delete Server Actions. |
| **Personal Finance Dashboard** | Complete (Mock — Cutover in 3.4) | `/dashboard` | In-Memory Session Mock | Still backed by `MockFinanceProvider` until Milestone 3.4 cutover; does not reflect live DB edits from `/transactions`/`/budgets` yet. |
| **Recurring Transactions** | Complete (Mock — Cutover in 3.4) | `/recurring` | In-Memory Session Mock | Scheduled templates separated from ledger; live CRUD and explicit `"Process Due Rules"` RPC integration scheduled for Milestone 3.4. |
| **Reports & CSV Export** | Complete (Mock — Cutover in 3.5) | `/reports`, `lib/format/csv.ts` | In-Memory Session Mock | Multi-month charts, MoM comparison, client-side CSV download; live DB queries & `/api/exports/transactions` scheduled for Milestone 3.5. |
| **Settings** | Complete (Mixed — Cutover in 3.4) | `/settings` | Live Auth + Local Theme + Mock Prefs | Email/ID/role from Supabase Auth; theme saved in browser; profile currency/start day DB persistence scheduled for Milestone 3.4. |
