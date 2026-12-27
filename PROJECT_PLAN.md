# PennyWise — Project Plan

## 1. Overview
**PennyWise** is a personal finance management application built with **Next.js `16.5.0` App Router**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Recharts**, and **Supabase Auth**. It provides INR-first personal finance workflows across a responsive dashboard shell, income and expense ledger, category management, monthly budgets, recurring rules, spending analytics, CSV exports, and settings.

---

## 2. Current Architecture & Technology Stack

| Layer | Current Implementation | Notes |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.5.0` (App Router, `cacheComponents: true`, `proxy.ts`), React `19.3.1`, TypeScript `^5` | Server Components by default; Client Components strictly for interactive forms, charts, dialogs, and shell state. |
| **Styling & UI** | Tailwind CSS `3.4.19`, shadcn/ui (`new-york`), Radix UI primitives, `lucide-react`, `next-themes`, `recharts` `^3.11.3` | Warm fintech palette (amber/orange primary, emerald income, warm orange expenses, muted red alerts) with light & dark modes. |
| **Authentication** | Supabase Auth (`@supabase/ssr`, `@supabase/supabase-js`) + `proxy.ts` + `lib/auth/dal.ts` | Live cookie-backed auth; `requireUser()` enforces server-side verification inside `<Suspense>` boundaries. |
| **Currency & Math** | `INR` default (`₹`), `en-IN` grouping, integer paise (`amountPaise`, `limitPaise`) | All calculations use validated safe integers in `lib/format/currency.ts` with zero float math on money. |
| **Finance Data Layer** | Hybrid: Live Supabase (`Categories`, `Transactions`, `Budgets`) + `MockFinanceProvider` (`Dashboard`, `Recurring`, `Reports`, `Settings`) | `lib/data/supabase-finance-repository.ts` + `features/*/actions.ts` handle live CRUD; remaining routes cut over in Milestones 3.4–3.5. |
| **Persistence** | **Auth, Theme, Categories, Transactions & Budgets persisted in Supabase Postgres + RLS** | Remaining modules (`Dashboard`, `Recurring`, `Reports`, `Settings` preferences) use session mock until Milestones 3.4–3.5. |

---

## 3. Phase Roadmap

### Phase 1: Foundation & Project Hygiene *(Completed)*
- Initialized isolated Git repository inside `pennywise/`.
- Verified `.gitignore` and `.env.local` protection.
- Updated metadata/branding, hardened `/auth/confirm` redirects (`lib/auth/redirects.ts`), added `router.refresh()` on auth mutations, and implemented `lib/auth/dal.ts` (`server-only`).
- Created baseline project documentation.

### Phase 2: App Shell & Frontend Development *(Completed — Mock Data Mode)*
- **Milestone 1:** Installed `recharts` and Radix UI primitives; created domain types (`lib/types/finance.ts`), INR/date utilities (`lib/format/currency.ts`, `lib/format/dates.ts`), fictional dataset, and repository layer.
- **Milestone 2:** Built responsive App Shell (`AppSidebar` with desktop collapse & tooltips, mobile `Sheet` drawer, `AppHeader`, `UserMenu`), warm theme tokens, and updated `DEFAULT_AUTH_REDIRECT` to `/dashboard`.
- **Milestone 3:** Built `/dashboard` with 4 KPI cards, 6-month Income vs. Expenses chart, Category Breakdown donut chart, latest 5 Recent Transactions, and Monthly Budget Overview.
- **Milestone 4:** Built `/transactions`, `/budgets`, `/categories` (with safe reassignment guard), `/recurring`, `/reports` (with Savings Trend chart & UTF-8 BOM formula-safe CSV export), and `/settings`, backed by shared `MockFinanceProvider` + `lib/data/finance-selectors.ts`.
- **Milestone 5:** Updated documentation, completed codebase/security audit, and verified typecheck, lint, build, and automated checks.

### Phase 3: Database Setup & Live Supabase Persistence *(In Progress)*
- **Milestone 3.1 *(Completed)*:** Finalized synchronized schema (`supabase/migrations/0001_initial_schema.sql`, `DATABASE_SCHEMA.md`), applied to Supabase PostgreSQL 17.12, installed `zod`, and added typed `Database` definitions (`lib/supabase/types.ts`).
- **Milestone 3.2 *(Completed)*:** Created Zod validation schemas (`lib/validation/finance.ts`) and server-only RLS-scoped `lib/data/supabase-finance-repository.ts`.
- **Milestone 3.3 *(Completed)*:** Implemented Server Actions (`features/categories/actions.ts`, `features/transactions/actions.ts`, `features/budgets/actions.ts`), safe error translation (`lib/supabase/errors.ts`), explicit budget-conflict handling on category reassignment, and cut over `/categories`, `/transactions`, and `/budgets` to live Supabase Postgres.
- **Milestone 3.4 *(Next)*:** Wire `/recurring` (including explicit `"Process Due Rules"` action), `/settings` profile persistence, and `/dashboard` to live Supabase data; add optional explicitly confirmed sample-data seeding; remove `MockFinanceProvider` once all dependencies are migrated.
- **Milestone 3.5:** Wire `/reports` to live queries and implement authenticated `GET /api/exports/transactions` CSV route.

### Phase 4 (Future): Hardening & Deployment Readiness
- End-to-end authenticated browser verification across all CRUD flows and RLS boundaries.
- Production deployment checklist and starter boilerplate cleanup (`/protected`, `components/tutorial/*` if no longer needed).
