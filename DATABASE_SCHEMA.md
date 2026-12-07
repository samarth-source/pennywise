# PennyWise — Database Schema Specification

> **Status:** Reference specification only — **not yet executed** in Supabase. Apply via the **Supabase SQL Editor** when transitioning from mock data to live persistence.

---

## 1. Monetary & Currency Conventions
- **Default Currency:** `INR` (ISO-4217 code `'INR'`, symbol `₹`).
- **Storage Unit:** Integer **paise** stored in PostgreSQL `BIGINT` columns (`amount_paise`, `limit_paise`), where `₹1.00 = 100 paise`.
- **Sign Convention:** Stored amounts are strictly positive (`CHECK (amount_paise > 0)`). Direction (`income` vs `expense`) is represented explicitly by the `type` column.
- **Security:** Every user-owned table enables **Row Level Security (RLS)** with `auth.uid() = user_id` policies.

---

## 2. Entity Overview

```text
auth.users (Supabase Auth)
  ├── 1:1 ──▶ profiles (default_currency = 'INR', month_start_day)
  ├── 1:N ──▶ categories (income | expense)
  ├── 1:N ──▶ recurring_rules ──▶ categories
  ├── 1:N ──▶ transactions ─────▶ categories, recurring_rules (optional)
  └── 1:N ──▶ budgets ──────────▶ categories (per month)
```

---

## 3. SQL Schema (For Supabase SQL Editor)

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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 3. Transaction Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  type text not null check (type in ('income', 'expense')),
  color text not null default '#10b981',
  icon text not null default 'wallet',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_categories_user_name_type
  on public.categories (user_id, lower(trim(name)), type);

create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- 4. Recurring Transaction Rules
create table if not exists public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  type text not null check (type in ('income', 'expense')),
  amount_paise bigint not null check (amount_paise > 0),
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
  check (end_date is null or end_date >= start_date)
);

create index if not exists idx_recurring_rules_user_active_next
  on public.recurring_rules (user_id, is_active, next_run_date);

create trigger trg_recurring_rules_updated_at
  before update on public.recurring_rules
  for each row execute function public.set_updated_at();

-- 5. Transactions (Income & Expenses)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  recurring_rule_id uuid references public.recurring_rules(id) on delete set null,
  type text not null check (type in ('income', 'expense')),
  amount_paise bigint not null check (amount_paise > 0),
  occurred_on date not null,
  description text not null check (char_length(trim(description)) between 1 and 200),
  notes text,
  -- Prevents duplicate recurring generation for the same rule & date
  occurrence_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_occurred_on
  on public.transactions (user_id, occurred_on desc, created_at desc);

create index if not exists idx_transactions_user_category_date
  on public.transactions (user_id, category_id, occurred_on desc);

create unique index if not exists idx_transactions_recurring_idempotency
  on public.transactions (user_id, occurrence_key)
  where occurrence_key is not null;

create trigger trg_transactions_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

-- 6. Monthly Budgets
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  -- Normalized to the 1st day of the budget month (e.g., 2026-12-01)
  month date not null check (extract(day from month) = 1),
  limit_paise bigint not null check (limit_paise > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category_id, month)
);

create index if not exists idx_budgets_user_month
  on public.budgets (user_id, month);

create trigger trg_budgets_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();
```

---

## 4. Row Level Security (RLS) Policies

```sql
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.recurring_rules enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

-- Profiles
create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- Categories
create policy "Users manage own categories"
  on public.categories for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Recurring Rules
create policy "Users manage own recurring rules"
  on public.recurring_rules for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Transactions
create policy "Users manage own transactions"
  on public.transactions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Budgets
create policy "Users manage own budgets"
  on public.budgets for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

---

## 5. New-User Onboarding Trigger (Profile + Default Categories)

```sql
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, currency)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'INR'
  );

  insert into public.categories (user_id, name, type, color, icon)
  values
    (new.id, 'Salary', 'income', '#10b981', 'briefcase'),
    (new.id, 'Freelance', 'income', '#06b6d4', 'laptop'),
    (new.id, 'Investments', 'income', '#8b5cf6', 'trending-up'),
    (new.id, 'Housing & Rent', 'expense', '#ef4444', 'home'),
    (new.id, 'Groceries', 'expense', '#f59e0b', 'shopping-cart'),
    (new.id, 'Utilities & Bills', 'expense', '#3b82f6', 'zap'),
    (new.id, 'Dining Out', 'expense', '#ec4899', 'utensils'),
    (new.id, 'Transport', 'expense', '#6366f1', 'car'),
    (new.id, 'Healthcare', 'expense', '#14b8a6', 'heart-pulse');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```
