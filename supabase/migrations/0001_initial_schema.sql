-- PennyWise Initial Database Schema & RLS Specification
-- Synchronized with DATABASE_SCHEMA.md
-- Apply via Supabase SQL Editor (non-destructive, idempotent guards included).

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
  -- Prevents duplicate recurring generation for the same rule & due date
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
  -- Normalized to the 1st day of the budget month (e.g., 2026-12-01)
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

-- 7. Row Level Security (RLS) Policies
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.recurring_rules enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

-- Profiles
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Categories
drop policy if exists "Users manage own categories" on public.categories;
create policy "Users manage own categories"
  on public.categories for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Recurring Rules
drop policy if exists "Users manage own recurring rules" on public.recurring_rules;
create policy "Users manage own recurring rules"
  on public.recurring_rules for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.categories c
      where c.id = category_id and c.user_id = auth.uid()
    )
  );

-- Transactions
drop policy if exists "Users manage own transactions" on public.transactions;
create policy "Users manage own transactions"
  on public.transactions for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.categories c
      where c.id = category_id and c.user_id = auth.uid()
    )
    and (
      recurring_rule_id is null
      or exists (
        select 1 from public.recurring_rules r
        where r.id = recurring_rule_id and r.user_id = auth.uid()
      )
    )
  );

-- Budgets
drop policy if exists "Users manage own budgets" on public.budgets;
create policy "Users manage own budgets"
  on public.budgets for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.categories c
      where c.id = category_id and c.user_id = auth.uid()
    )
  );

-- 8. New-User Onboarding Trigger (Profile + Default INR Categories)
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
  )
  on conflict (id) do nothing;

  insert into public.categories (user_id, name, type, color, icon)
  values
    (new.id, 'Salary', 'income', '#059669', 'briefcase'),
    (new.id, 'Freelance', 'income', '#10b981', 'laptop'),
    (new.id, 'Dividends & Interest', 'income', '#14b8a6', 'trending-up'),
    (new.id, 'Housing & Rent', 'expense', '#ea580c', 'home'),
    (new.id, 'Groceries', 'expense', '#d97706', 'shopping-cart'),
    (new.id, 'Dining & Takeout', 'expense', '#f59e0b', 'utensils'),
    (new.id, 'Utilities & Bills', 'expense', '#b45309', 'zap'),
    (new.id, 'Transport & Fuel', 'expense', '#65a30d', 'car'),
    (new.id, 'Healthcare', 'expense', '#dc2626', 'heart-pulse'),
    (new.id, 'Subscriptions', 'expense', '#78716c', 'repeat')
  on conflict do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Idempotent backfill for accounts created prior to running this schema
insert into public.profiles (id, full_name, currency)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'full_name', ''),
  'INR'
from auth.users u
on conflict (id) do nothing;

insert into public.categories (user_id, name, type, color, icon)
select
  u.id,
  seed.name,
  seed.type,
  seed.color,
  seed.icon
from auth.users u
cross join (
  values
    ('Salary', 'income', '#059669', 'briefcase'),
    ('Freelance', 'income', '#10b981', 'laptop'),
    ('Dividends & Interest', 'income', '#14b8a6', 'trending-up'),
    ('Housing & Rent', 'expense', '#ea580c', 'home'),
    ('Groceries', 'expense', '#d97706', 'shopping-cart'),
    ('Dining & Takeout', 'expense', '#f59e0b', 'utensils'),
    ('Utilities & Bills', 'expense', '#b45309', 'zap'),
    ('Transport & Fuel', 'expense', '#65a30d', 'car'),
    ('Healthcare', 'expense', '#dc2626', 'heart-pulse'),
    ('Subscriptions', 'expense', '#78716c', 'repeat')
) as seed(name, type, color, icon)
on conflict (user_id, lower(trim(name)), type) do nothing;

-- 9. Explicit Recurring Rule Processing RPC (SECURITY INVOKER, RLS-enforced)
-- Invoked explicitly by the user via "Process Due Rules" (not on page load).
create or replace function public.process_due_recurring_rules(
  p_as_of date default current_date
)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_rule public.recurring_rules%rowtype;
  v_due_date date;
  v_last_processed date;
  v_next_date date;
  v_effective_end date;
  v_runs_for_rule integer;
  v_inserted_count integer := 0;
  v_row_count integer := 0;
  v_occurrence_key text;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  for v_rule in
    select *
    from public.recurring_rules
    where user_id = v_user_id
      and is_active = true
      and next_run_date <= p_as_of
    order by next_run_date asc, id asc
    for update skip locked
  loop
    v_effective_end := case
      when v_rule.end_date is not null and v_rule.end_date < p_as_of then v_rule.end_date
      else p_as_of
    end;

    v_due_date := v_rule.next_run_date;
    v_last_processed := v_rule.last_run_date;
    v_runs_for_rule := 0;

    while v_due_date <= v_effective_end and v_runs_for_rule < 24 loop
      v_occurrence_key := v_rule.id::text || ':' || to_char(v_due_date, 'YYYY-MM-DD');

      insert into public.transactions (
        user_id,
        category_id,
        recurring_rule_id,
        type,
        amount_paise,
        occurred_on,
        description,
        notes,
        occurrence_key
      )
      values (
        v_user_id,
        v_rule.category_id,
        v_rule.id,
        v_rule.type,
        v_rule.amount_paise,
        v_due_date,
        v_rule.description,
        v_rule.notes,
        v_occurrence_key
      )
      on conflict (user_id, occurrence_key)
      where occurrence_key is not null
      do nothing;

      get diagnostics v_row_count = row_count;
      v_inserted_count := v_inserted_count + v_row_count;
      v_last_processed := v_due_date;
      v_runs_for_rule := v_runs_for_rule + 1;

      v_next_date := case v_rule.frequency
        when 'daily' then (v_due_date + (v_rule.interval_count || ' days')::interval)::date
        when 'weekly' then (v_due_date + (v_rule.interval_count || ' weeks')::interval)::date
        when 'biweekly' then (v_due_date + ((v_rule.interval_count * 2) || ' weeks')::interval)::date
        when 'monthly' then (v_due_date + (v_rule.interval_count || ' months')::interval)::date
        when 'yearly' then (v_due_date + (v_rule.interval_count || ' years')::interval)::date
      end;

      v_due_date := v_next_date;
    end loop;

    update public.recurring_rules
    set
      last_run_date = v_last_processed,
      next_run_date = v_due_date,
      is_active = case
        when v_rule.end_date is not null and v_due_date > v_rule.end_date then false
        else is_active
      end
    where id = v_rule.id
      and user_id = v_user_id;
  end loop;

  return v_inserted_count;
end;
$$;

revoke all on function public.process_due_recurring_rules(date) from public;
grant execute on function public.process_due_recurring_rules(date) to authenticated;

-- 10. Safe Category Reassignment & Deletion RPC (Explicit Budget Conflict Handling)
create or replace function public.reassign_and_delete_category(
  p_source_id uuid,
  p_target_id uuid,
  p_budget_conflict text default 'reject'
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_source public.categories%rowtype;
  v_target public.categories%rowtype;
  v_conflict_months text;
  v_conflict_row record;
  v_combined_limit bigint;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_source_id = p_target_id then
    raise exception 'Replacement category must be different from the deleted category';
  end if;

  if p_budget_conflict is null
     or p_budget_conflict not in ('reject', 'keep_target', 'sum_limits') then
    raise exception 'Invalid budget conflict strategy: %', coalesce(p_budget_conflict, 'NULL');
  end if;

  select * into v_source
  from public.categories
  where id = p_source_id and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Source category not found';
  end if;

  select * into v_target
  from public.categories
  where id = p_target_id and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Target category not found';
  end if;

  if v_source.type <> v_target.type then
    raise exception 'Target category type (%) must match source category type (%)', v_target.type, v_source.type;
  end if;

  select string_agg(to_char(s.month, 'YYYY-MM'), ', ' order by s.month)
  into v_conflict_months
  from public.budgets s
  inner join public.budgets t
    on t.user_id = v_user_id
   and t.category_id = p_target_id
   and t.month = s.month
  where s.user_id = v_user_id
    and s.category_id = p_source_id;

  if v_conflict_months is not null and p_budget_conflict = 'reject' then
    raise exception 'BUDGET_CONFLICT: Conflicting budgets exist for months: %', v_conflict_months;
  end if;

  if v_conflict_months is not null then
    if p_budget_conflict = 'sum_limits' then
      for v_conflict_row in
        select s.id as source_budget_id, s.limit_paise as source_limit,
               t.id as target_budget_id, t.limit_paise as target_limit
        from public.budgets s
        inner join public.budgets t
          on t.user_id = v_user_id
         and t.category_id = p_target_id
         and t.month = s.month
        where s.user_id = v_user_id
          and s.category_id = p_source_id
      loop
        v_combined_limit := v_conflict_row.target_limit + v_conflict_row.source_limit;
        if v_combined_limit > 9000000000000000 then
          raise exception 'Combined budget limit exceeds maximum safe integer paise limit';
        end if;

        update public.budgets
        set limit_paise = v_combined_limit
        where id = v_conflict_row.target_budget_id
          and user_id = v_user_id;

        delete from public.budgets
        where id = v_conflict_row.source_budget_id
          and user_id = v_user_id;
      end loop;
    elsif p_budget_conflict = 'keep_target' then
      delete from public.budgets s
      using public.budgets t
      where s.user_id = v_user_id
        and s.category_id = p_source_id
        and t.user_id = v_user_id
        and t.category_id = p_target_id
        and t.month = s.month;
    end if;
  end if;

  update public.budgets
  set category_id = p_target_id
  where user_id = v_user_id
    and category_id = p_source_id;

  update public.recurring_rules
  set category_id = p_target_id
  where user_id = v_user_id
    and category_id = p_source_id;

  update public.transactions
  set category_id = p_target_id
  where user_id = v_user_id
    and category_id = p_source_id;

  delete from public.categories
  where id = p_source_id
    and user_id = v_user_id;
end;
$$;

revoke all on function public.reassign_and_delete_category(uuid, uuid, text) from public;
grant execute on function public.reassign_and_delete_category(uuid, uuid, text) to authenticated;

-- 11. Optional Sample-Data Seeding (Deferred to Milestone 3.4)
-- Intentionally omitted from 0001_initial_schema.sql so the core schema
-- migration contains only production tables, RLS policies, onboarding triggers,
-- and transactional RPCs. Optional, explicitly confirmed sample-data seeding
-- (using ON CONFLICT DO NOTHING and never overwriting real user records) is
-- deferred to Milestone 3.4.
