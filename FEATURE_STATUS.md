# PennyWise — Feature Status Tracker

Last updated: Phase 1 (Foundation & Project Hygiene)

| Feature / Module | Status | Route(s) / Location | Data Mode | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Git & Env Hygiene** | In Progress (Phase 1) | `.git/`, `.gitignore`, `.env.example` | N/A | Isolated Git repo initialized inside `pennywise/`; `.env.local` ignored. |
| **App Branding & Metadata** | In Progress (Phase 1) | `app/layout.tsx`, `app/page.tsx`, `app/protected/layout.tsx` | N/A | Updated title/description and header branding to PennyWise. |
| **Auth & Security Hardening** | In Progress (Phase 1) | `app/auth/*`, `proxy.ts`, `lib/auth/redirects.ts`, `lib/auth/dal.ts` | Live Supabase Auth | Email/password auth retained; redirect sanitization, `router.refresh()`, and server DAL added. |
| **Personal Finance Dashboard** | Not Started (Phase 2) | `/dashboard` | Mock (Phase 2) → Live (Phase 5) | KPI cards, monthly INR summary, recent activity, budget health. |
| **Income & Expense Tracking** | Not Started (Phase 3) | `/transactions` | Mock (Phase 3) → Live (Phase 5) | CRUD ledger, search, category/type/date filters, `amount_paise` integer math. |
| **Transaction Categories** | Not Started (Phase 3) | `/categories` | Mock (Phase 3) → Live (Phase 5) | Income/expense categories with icon, color, archive toggle. |
| **Monthly Budgets** | Not Started (Phase 4) | `/budgets` | Mock (Phase 4) → Live (Phase 5) | Monthly `limit_paise` allocations and spend-vs-budget progress. |
| **Spending Analytics & Charts** | Not Started (Phase 4) | `/reports` & `/dashboard` | Mock (Phase 4) → Live (Phase 5) | Monthly cashflow trends, category breakdown, savings rate. |
| **Financial Reports & CSV Export** | Not Started (Phase 4/5) | `/reports`, `/api/exports/transactions` | Mock (Phase 4) → Live (Phase 5) | Filtered period summaries + formula-safe CSV export. |
| **Recurring Transactions** | Not Started (Phase 4/5) | `/recurring` | Mock (Phase 4) → Live (Phase 5) | Schedule rules & idempotent `occurrence_key` materialization. |
