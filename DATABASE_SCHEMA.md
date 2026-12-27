# PennyWise — Database Schema Specification

> **Status:** Reference specification synchronized with [supabase/migrations/0001_initial_schema.sql](supabase/migrations/0001_initial_schema.sql) — **not yet executed** in Supabase. Apply via the **Supabase SQL Editor** when ready to activate live persistence.

---

## 1. Monetary, Precision & Security Conventions
- **Default Currency:** `INR` (ISO-4217 code `'INR'`, symbol `₹`).
- **Storage Unit:** Integer **paise** stored in PostgreSQL `BIGINT` columns (`amount_paise`, `limit_paise`, `opening_balance_paise`), where `₹1.00 = 100 paise`.
- **JavaScript Safe-Integer Bounds:** Every `BIGINT` money column enforces `<= 9000000000000000` (within `Number.MAX_SAFE_INTEGER = 9,007,199,254,740,991`), paired with `assertSafePaise()` in TypeScript.
- **Cross-Tenant Integrity:** `categories` and `recurring_rules` expose `UNIQUE (user_id, id)` so `transactions`, `budgets`, and `recurring_rules` enforce composite `(user_id, category_id)` and `(user_id, recurring_rule_id)` foreign keys in addition to RLS `WITH CHECK` policies. `fk_transactions_user_recurring_rule` uses PostgreSQL 15+ `ON DELETE SET NULL (recurring_rule_id)` so deleting a recurring rule clears `recurring_rule_id` without modifying `user_id`.
- **Non-Destructive Migration Policy:** Migrations are strictly forward-only and additive. Never run `DROP TABLE ... CASCADE` rollback scripts on populated finance tables.
- **Restricted RPC Permissions:** User-invoked RPCs (`process_due_recurring_rules`, `reassign_and_delete_category`) use `SECURITY INVOKER`, explicit `auth.uid()` guards, `REVOKE ALL ... FROM PUBLIC`, and `GRANT EXECUTE ... TO authenticated`. Trigger-only `handle_new_user()` revokes execute from `public`, `anon`, and `authenticated`.

---

## 2. Entity Overview

```text
auth.users (Supabase Auth)
  ├── 1:1 ──▶ profiles (currency = 'INR', month_start_day, opening_balance_paise)
  ├── 1:N ──▶ categories (income | expense, unique(user_id, id))
  ├── 1:N ──▶ recurring_rules ──▶ categories (user_id, category_id)
  ├── 1:N ──▶ transactions ─────▶ categories (user_id, category_id), recurring_rules (user_id, recurring_rule_id)
  └── 1:N ──▶ budgets ──────────▶ categories (user_id, category_id, per month)
```

---

## 3. Synchronized SQL Migration (`supabase/migrations/0001_initial_schema.sql`)

```sql
-- 1. Helper trigger function for updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  currency text not null default 'INR' check (char_length(currency) = 3),
  month_start_day smallint not null default 1 check (month_start_day between 1 and 28),
  opening_balance_paise bigint not null default 0
    check (opening_balance_paise between -9000000000000000 and 9000000000000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 3. Transaction Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  type text not null check (type in ('income', 'expense')),
  color text not null default '#059669',
  icon text not null default 'wallet',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

create unique index if not exists idx_categories_user_name_type
  on public.categories (user_id, lower(trim(name)), type);

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- 4. Recurring Transaction Rules
create table if not exists public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null,
  type text not null check (type in ('income', 'expense')),
  amount_paise bigint not null
    check (amount_paise > 0 and amount_paise <= 9000000000000000),
  description text not null check (char_length(trim(description)) between 1 and 200),
  notes text,
  frequency text not null check (frequency in ('daily', 'weekly', 'biweekly', 'monthly', 'yearly')),
  interval_count integer not null default 1 check (interval_count >= 1),
  start_date date not null,
  end_date date,
  next_run_date date not null,
  last_run_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  constraint fk_recurring_rules_user_category
    foreign key (user_id, category_id)
    references public.categories(user_id, id)
    on delete restrict,
  check (end_date is null or end_date >= start_date)
);

create index if not exists idx_recurring_rules_user_active_next
  on public.recurring_rules (user_id, is_active, next_run_date);

drop trigger if exists trg_recurring_rules_updated_at on public.recurring_rules;
create trigger trg_recurring_rules_updated_at
  before update on public.recurring_rules
  for each row execute function public.set_updated_at();

-- 5. Transactions (Income & Expenses)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null,
  recurring_rule_id uuid,
  type text not null check (type in ('income', 'expense')),
  amount_paise bigint not null
    check (amount_paise > 0 and amount_paise <= 9000000000000000),
  occurred_on date not null,
  description text not null check (char_length(trim(description)) between 1 and 200),
  notes text,
  occurrence_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fk_transactions_user_category
    foreign key (user_id, category_id)
    references public.categories(user_id, id)
    on delete restrict,
  constraint fk_transactions_user_recurring_rule
    foreign key (user_id, recurring_rule_id)
    references public.recurring_rules(user_id, id)
    on delete set null (recurring_rule_id)
);

create index if not exists idx_transactions_user_occurred_on
  on public.transactions (user_id, occurred_on desc, created_at desc);

create index if not exists idx_transactions_user_category_date
  on public.transactions (user_id, category_id, occurred_on desc);

create unique index if not exists idx_transactions_recurring_idempotency
  on public.transactions (user_id, occurrence_key)
  where occurrence_key is not null;

drop trigger if exists trg_transactions_updated_at on public.transactions;
create trigger trg_transactions_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

-- 6. Monthly Budgets
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null,
  month date not null check (extract(day from month) = 1),
  limit_paise bigint not null
    check (limit_paise > 0 and limit_paise <= 9000000000000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category_id, month),
  constraint fk_budgets_user_category
    foreign key (user_id, category_id)
    references public.categories(user_id, id)
    on delete cascade
);

create index if not exists idx_budgets_user_month
  on public.budgets (user_id, month);

drop trigger if exists trg_budgets_updated_at on public.budgets;
create trigger trg_budgets_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();
```

---

## 4. Row Level Security (RLS), Triggers & RPC Summary
The full SQL for RLS policies, `handle_new_user()` (plus idempotent backfill for pre-existing `auth.users`), `process_due_recurring_rules(p_as_of date)`, and `reassign_and_delete_category(p_source_id uuid, p_target_id uuid, p_budget_conflict text)` lives directly in [supabase/migrations/0001_initial_schema.sql](supabase/migrations/0001_initial_schema.sql):

- **Explicit Recurring Processing (`process_due_recurring_rules`)**:
  - Executed **only** on explicit user request (`"Process Due Rules"`), not on `/dashboard` or `/recurring` page loads.
  - Uses `FOR UPDATE SKIP LOCKED`, caps catch-up runs at **24 occurrences per rule per call**, generates deterministic `occurrence_key = rule_id || ':' || due_date` with `ON CONFLICT DO NOTHING`, and advances `next_run_date`.
- **Explicit Budget Conflict Handling (`reassign_and_delete_category`)**:
  - Explicitly rejects `NULL` or invalid `p_budget_conflict` values (`Invalid budget conflict strategy: NULL`).
  - Defaults to `p_budget_conflict = 'reject'` and throws `BUDGET_CONFLICT` listing conflicting months if both source and target categories have budgets in the same month.
  - Supports explicit `'keep_target'` or `'sum_limits'` resolution when confirmed by the user.
- **Idempotent Existing-User Backfill**:
  - Inserts missing `profiles` rows (`ON CONFLICT (id) DO NOTHING`) and evaluates each default category individually per user (`ON CONFLICT (user_id, lower(trim(name)), type) DO NOTHING`), preserving all existing user-created categories.
- **Optional Sample-Data Seeding *(Deferred to Milestone 3.4)***:
  - Intentionally deferred from `0001_initial_schema.sql` to Milestone 3.4, where it will require explicit user confirmation in the UI and use `ON CONFLICT DO NOTHING` so real user records are never overwritten.
