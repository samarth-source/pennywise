import "server-only";

import { requireUser, type AuthUser } from "@/lib/auth/dal";
import {
  deriveBudgetsWithProgress,
  deriveCategoriesWithStats,
  deriveDashboardData,
  deriveRecurringRules,
  deriveReportsData,
  deriveTransactions,
} from "@/lib/data/finance-selectors";
import { assertSafePaise } from "@/lib/format/currency";
import { getMonthKeyFromDate } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import type {
  Budget,
  BudgetWithProgress,
  Category,
  CategoryWithStats,
  DashboardData,
  RecurringRule,
  ReportsData,
  Transaction,
  TransactionFilters,
  TransactionWithCategory,
  UserPreferences,
} from "@/lib/types/finance";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];
type TransactionRow = Database["public"]["Tables"]["transactions"]["Row"];
type BudgetRow = Database["public"]["Tables"]["budgets"]["Row"];
type RecurringRuleRow = Database["public"]["Tables"]["recurring_rules"]["Row"];

export interface UserProfileSettings extends UserPreferences {
  fullName: string | null;
  openingBalancePaise: number;
}

function getCurrentCalendarMonthKey(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function mapCategoryRow(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    color: row.color,
    icon: row.icon,
    isArchived: row.is_archived,
  };
}

function mapTransactionRow(row: TransactionRow): Transaction {
  return {
    id: row.id,
    categoryId: row.category_id,
    recurringRuleId: row.recurring_rule_id,
    type: row.type,
    amountPaise: assertSafePaise(row.amount_paise, "transactions.amount_paise"),
    occurredOn: row.occurred_on,
    description: row.description,
    notes: row.notes,
  };
}

function mapBudgetRow(row: BudgetRow): Budget {
  return {
    id: row.id,
    categoryId: row.category_id,
    month: row.month,
    limitPaise: assertSafePaise(row.limit_paise, "budgets.limit_paise"),
  };
}

function mapRecurringRuleRow(
  row: RecurringRuleRow,
): Omit<RecurringRule, "category"> {
  return {
    id: row.id,
    categoryId: row.category_id,
    type: row.type,
    amountPaise: assertSafePaise(
      row.amount_paise,
      "recurring_rules.amount_paise",
    ),
    description: row.description,
    frequency: row.frequency,
    intervalCount: row.interval_count,
    startDate: row.start_date,
    endDate: row.end_date,
    nextRunDate: row.next_run_date,
    lastRunDate: row.last_run_date,
    isActive: row.is_active,
  };
}

function mapProfileRow(row: ProfileRow | null): UserProfileSettings {
  if (!row) {
    return {
      fullName: null,
      currency: "INR",
      locale: "en-IN",
      monthStartDay: 1,
      openingBalancePaise: 0,
    };
  }

  return {
    fullName: row.full_name,
    currency: "INR",
    locale: "en-IN",
    monthStartDay: row.month_start_day,
    openingBalancePaise: assertSafePaise(
      row.opening_balance_paise,
      "profiles.opening_balance_paise",
    ),
  };
}

async function fetchUserScopedRawData(user: AuthUser) {
  const supabase = await createClient();

  const [profileRes, categoriesRes, transactionsRes, budgetsRes] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("categories")
        .select("*")
        .eq("user_id", user.id)
        .order("name", { ascending: true }),
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("budgets")
        .select("*")
        .eq("user_id", user.id),
    ]);

  if (profileRes.error) {
    throw new Error(`Failed to load profile: ${profileRes.error.message}`);
  }
  if (categoriesRes.error) {
    throw new Error(
      `Failed to load categories: ${categoriesRes.error.message}`,
    );
  }
  if (transactionsRes.error) {
    throw new Error(
      `Failed to load transactions: ${transactionsRes.error.message}`,
    );
  }
  if (budgetsRes.error) {
    throw new Error(`Failed to load budgets: ${budgetsRes.error.message}`);
  }

  return {
    profile: mapProfileRow(profileRes.data),
    categories: (categoriesRes.data ?? []).map(mapCategoryRow),
    transactions: (transactionsRes.data ?? []).map(mapTransactionRow),
    budgets: (budgetsRes.data ?? []).map(mapBudgetRow),
  };
}

/**
 * Loads live RLS-scoped dashboard KPIs, cashflow charts, category breakdown,
 * recent transactions, and monthly budgets for the authenticated session user.
 */
export async function getLiveDashboardData(
  monthKey = getCurrentCalendarMonthKey(),
): Promise<DashboardData> {
  const user = await requireUser();
  const { profile, categories, transactions, budgets } =
    await fetchUserScopedRawData(user);

  return deriveDashboardData({
    categories,
    transactions,
    budgets,
    openingBalancePaise: profile.openingBalancePaise,
    monthKey,
  });
}

/**
 * Loads live RLS-scoped transactions for an authenticated user (supports both
 * Server Components via `requireUser()` and API routes via `verifyApiUser()`).
 */
export async function getLiveTransactionsForUser(
  user: AuthUser,
  filters: TransactionFilters = {},
): Promise<TransactionWithCategory[]> {
  const supabase = await createClient();

  const [categoriesRes, transactionsRes] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .eq("user_id", user.id)
      .order("name", { ascending: true }),
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  if (categoriesRes.error) {
    throw new Error(
      `Failed to load categories: ${categoriesRes.error.message}`,
    );
  }
  if (transactionsRes.error) {
    throw new Error(
      `Failed to load transactions: ${transactionsRes.error.message}`,
    );
  }

  return deriveTransactions(
    (transactionsRes.data ?? []).map(mapTransactionRow),
    (categoriesRes.data ?? []).map(mapCategoryRow),
    filters,
  );
}

export async function getLiveTransactions(
  filters: TransactionFilters = {},
): Promise<TransactionWithCategory[]> {
  const user = await requireUser();
  return getLiveTransactionsForUser(user, filters);
}

export async function getLiveCategories(): Promise<CategoryWithStats[]> {
  const user = await requireUser();
  const supabase = await createClient();

  const [categoriesRes, transactionsRes] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .eq("user_id", user.id)
      .order("name", { ascending: true }),
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id),
  ]);

  if (categoriesRes.error) {
    throw new Error(
      `Failed to load categories: ${categoriesRes.error.message}`,
    );
  }
  if (transactionsRes.error) {
    throw new Error(
      `Failed to load transactions: ${transactionsRes.error.message}`,
    );
  }

  return deriveCategoriesWithStats(
    (categoriesRes.data ?? []).map(mapCategoryRow),
    (transactionsRes.data ?? []).map(mapTransactionRow),
  );
}

export async function getLiveBudgets(
  monthKey = getCurrentCalendarMonthKey(),
): Promise<BudgetWithProgress[]> {
  const user = await requireUser();
  const { categories, transactions, budgets } =
    await fetchUserScopedRawData(user);

  return deriveBudgetsWithProgress(budgets, transactions, categories, monthKey);
}

export async function getLiveRecurringRules(): Promise<RecurringRule[]> {
  const user = await requireUser();
  const supabase = await createClient();

  const [categoriesRes, rulesRes] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .eq("user_id", user.id)
      .order("name", { ascending: true }),
    supabase
      .from("recurring_rules")
      .select("*")
      .eq("user_id", user.id)
      .order("next_run_date", { ascending: true }),
  ]);

  if (categoriesRes.error) {
    throw new Error(
      `Failed to load categories: ${categoriesRes.error.message}`,
    );
  }
  if (rulesRes.error) {
    throw new Error(
      `Failed to load recurring rules: ${rulesRes.error.message}`,
    );
  }

  return deriveRecurringRules(
    (rulesRes.data ?? []).map(mapRecurringRuleRow),
    (categoriesRes.data ?? []).map(mapCategoryRow),
  );
}

export async function getLiveReportsData(
  monthKey: string | "all" = "all",
): Promise<ReportsData> {
  const user = await requireUser();
  const { categories, transactions } = await fetchUserScopedRawData(user);

  return deriveReportsData(categories, transactions, monthKey);
}

export async function getLiveUserPreferences(): Promise<UserProfileSettings> {
  const user = await requireUser();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load user profile: ${error.message}`);
  }

  return mapProfileRow(data);
}

export interface CategoryLinkCounts {
  transactions: number;
  budgets: number;
  recurring: number;
}

export interface CategoriesPageData {
  categories: CategoryWithStats[];
  linkCountsByCategoryId: Record<string, CategoryLinkCounts>;
}

/**
 * Loads live categories enriched with transaction stats plus per-category
 * reference counts across transactions, budgets, and recurring rules so
 * deletion/reassignment UI can handle linked records safely.
 */
export async function getLiveCategoriesPageData(): Promise<CategoriesPageData> {
  const user = await requireUser();
  const supabase = await createClient();

  const [categoriesRes, transactionsRes, budgetsRes, recurringRes] =
    await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .eq("user_id", user.id)
        .order("name", { ascending: true }),
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id),
      supabase
        .from("budgets")
        .select("id, category_id")
        .eq("user_id", user.id),
      supabase
        .from("recurring_rules")
        .select("id, category_id")
        .eq("user_id", user.id),
    ]);

  if (categoriesRes.error) {
    throw new Error(
      `Failed to load categories: ${categoriesRes.error.message}`,
    );
  }
  if (transactionsRes.error) {
    throw new Error(
      `Failed to load transactions: ${transactionsRes.error.message}`,
    );
  }
  if (budgetsRes.error) {
    throw new Error(`Failed to load budgets: ${budgetsRes.error.message}`);
  }
  if (recurringRes.error) {
    throw new Error(
      `Failed to load recurring rules: ${recurringRes.error.message}`,
    );
  }

  const mappedCategories = (categoriesRes.data ?? []).map(mapCategoryRow);
  const mappedTransactions = (transactionsRes.data ?? []).map(mapTransactionRow);

  const linkCountsByCategoryId: Record<string, CategoryLinkCounts> = {};
  for (const cat of mappedCategories) {
    linkCountsByCategoryId[cat.id] = {
      transactions: 0,
      budgets: 0,
      recurring: 0,
    };
  }

  for (const tx of mappedTransactions) {
    if (linkCountsByCategoryId[tx.categoryId]) {
      linkCountsByCategoryId[tx.categoryId].transactions += 1;
    }
  }
  for (const b of budgetsRes.data ?? []) {
    if (linkCountsByCategoryId[b.category_id]) {
      linkCountsByCategoryId[b.category_id].budgets += 1;
    }
  }
  for (const r of recurringRes.data ?? []) {
    if (linkCountsByCategoryId[r.category_id]) {
      linkCountsByCategoryId[r.category_id].recurring += 1;
    }
  }

  return {
    categories: deriveCategoriesWithStats(mappedCategories, mappedTransactions),
    linkCountsByCategoryId,
  };
}

export interface TransactionsPageData {
  transactions: TransactionWithCategory[];
  categories: Category[];
  activeMonthKey: string;
}

/**
 * Loads live user transactions and categories for the `/transactions` ledger.
 */
export async function getLiveTransactionsPageData(): Promise<TransactionsPageData> {
  const user = await requireUser();
  const { categories, transactions } = await fetchUserScopedRawData(user);

  return {
    transactions: deriveTransactions(transactions, categories),
    categories,
    activeMonthKey: getCurrentCalendarMonthKey(),
  };
}

export interface BudgetsPageData {
  activeMonthKey: string;
  availableMonths: string[];
  budgetsByMonth: Record<string, BudgetWithProgress[]>;
  expenseCategories: Category[];
}

/**
 * Loads live budgets reconciled against monthly expense transactions for
 * every active month present in the user's records plus the current month.
 */
export async function getLiveBudgetsPageData(): Promise<BudgetsPageData> {
  const user = await requireUser();
  const { categories, transactions, budgets } =
    await fetchUserScopedRawData(user);

  const activeMonthKey = getCurrentCalendarMonthKey();
  const monthKeys = new Set<string>([activeMonthKey]);

  for (const tx of transactions) {
    monthKeys.add(getMonthKeyFromDate(tx.occurredOn));
  }
  for (const b of budgets) {
    monthKeys.add(getMonthKeyFromDate(b.month));
  }

  const availableMonths = Array.from(monthKeys).sort((a, b) =>
    b.localeCompare(a),
  );

  const budgetsByMonth: Record<string, BudgetWithProgress[]> = {};
  for (const monthKey of availableMonths) {
    budgetsByMonth[monthKey] = deriveBudgetsWithProgress(
      budgets,
      transactions,
      categories,
      monthKey,
    );
  }

  return {
    activeMonthKey,
    availableMonths,
    budgetsByMonth,
    expenseCategories: categories.filter(
      (c) => !c.isArchived && c.type === "expense",
    ),
  };
}
