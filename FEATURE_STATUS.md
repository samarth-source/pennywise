# PennyWise — Feature Status Tracker

Last updated: Phase 2 — Milestone 5 (Frontend Complete in Mock/Session Mode; Database Not Connected Yet)

| Feature / Module | Status | Route(s) / Location | Data Mode | Notes & Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **Git & Env Hygiene** | Complete | `.git/`, `.gitignore`, `.env.example` | N/A | Isolated Git repo on `main`; `.env.local` ignored; no secrets committed. |
| **Authentication & DAL** | Complete (Live) | `app/auth/*`, `proxy.ts`, `lib/auth/dal.ts`, `lib/auth/redirects.ts` | Live Supabase Auth | Email/password sign-up, login, reset/update password, OTP confirm redirect validation, `requireUser()` DAL. |
| **Responsive App Shell** | Complete | `app/(app)/layout.tsx`, `components/layout/*` | Live Auth + Theme | Collapsible desktop sidebar with tooltips, mobile `Sheet` drawer, INR indicator, `ThemeSwitcher`, `UserMenu`. |
| **Personal Finance Dashboard** | Complete (Mock) | `/dashboard` | In-Memory Session Mock | 4 KPI cards, Income vs. Expenses chart, Expense Breakdown donut, 5 Recent Transactions, Monthly Budget Overview. Resets on reload. |
| **Income & Expense Tracking** | Complete (Mock) | `/transactions` | In-Memory Session Mock | Search, type/category/month filters, date & amount sorting, responsive table/cards, Add/Edit/Delete dialogs. Resets on reload. |
| **Monthly Budgets** | Complete (Mock) | `/budgets` | In-Memory Session Mock | Month selector, KPI strip, ≥80% warning / >100% exceeded alerts, Create/Edit/Delete in integer paise. Resets on reload. |
| **Transaction Categories** | Complete (Mock) | `/categories` | In-Memory Session Mock | Separate income/expense grids, transaction counts & totals, Add/Edit, and safe Reassign & Delete guard. Resets on reload. |
| **Recurring Transactions** | Complete (Mock) | `/recurring` | In-Memory Session Mock | Scheduled templates separated from ledger; Add/Edit/Pause-Resume/Delete. Does not auto-generate ledger rows yet. |
| **Reports & CSV Export** | Complete (Mock) | `/reports`, `lib/format/csv.ts` | In-Memory Session Mock | Period selector, Cashflow/Breakdown/Savings Trend charts, MoM table, client-side formula-safe CSV download. |
| **Settings** | Complete (Mixed) | `/settings` | Live Auth + Local Theme + Mock Prefs | Email/ID/role from Supabase Auth; theme saved in browser; INR & fiscal start day are session-only (not persisted to DB). |
| **Supabase DB & RLS Persistence** | Not Started (Next Phase) | `DATABASE_SCHEMA.md` | Planned | SQL schema documented; no tables created or migrations executed yet. |
| **Live CSV API Route** | Not Started (Next Phase) | `/api/exports/transactions` | Planned | Currently handled client-side in `/reports`; server route planned with Supabase integration. |
