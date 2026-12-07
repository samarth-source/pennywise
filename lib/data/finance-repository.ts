import {
  deriveBudgetsWithProgress,
  deriveCategoriesWithStats,
  deriveDashboardData,
  deriveRecurringRules,
  deriveReportsData,
  deriveTransactions,
} from "@/lib/data/finance-selectors";
import {
  MOCK_BUDGETS,
  MOCK_CATEGORIES,
  MOCK_CURRENT_MONTH,
  MOCK_OPENING_BALANCE_PAISE,
  MOCK_RECURRING_RULES,
  MOCK_TRANSACTIONS,
  MOCK_USER_PREFERENCES,
} from "@/lib/data/mock-finance-data";
import type {
  BudgetWithProgress,
  CategoryWithStats,
  DashboardData,
  FinanceStateSnapshot,
  RecurringRule,
  ReportsData,
  TransactionFilters,
  TransactionWithCategory,
  UserPreferences,
} from "@/lib/types/finance";

/**
 * Returns the initial mock state snapshot for the authenticated session.
 * Replaced by live Supabase queries in Phase 5.
 */
export async function getInitialFinanceSnapshot(
  userId: string,
): Promise<FinanceStateSnapshot> {
  void userId;
  return {
    categories: MOCK_CATEGORIES,
    transactions: MOCK_TRANSACTIONS,
    budgets: MOCK_BUDGETS,
    recurringRules: MOCK_RECURRING_RULES,
    preferences: MOCK_USER_PREFERENCES,
    openingBalancePaise: MOCK_OPENING_BALANCE_PAISE,
    activeMonthKey: MOCK_CURRENT_MONTH,
  };
}

/**
 * Retrieves dashboard KPIs, cashflow chart data, category breakdown, recent
 * transactions, and monthly budget progress.
 *
 * NOTE: `userId` is preserved for Phase 5 Supabase RLS integration. During
 * Phases 2–4, this repository returns deterministic fictional mock data.
 */
export async function getDashboardData(
  userId: string,
  monthKey = MOCK_CURRENT_MONTH,
): Promise<DashboardData> {
  void userId;
  return deriveDashboardData({
    categories: MOCK_CATEGORIES,
    transactions: MOCK_TRANSACTIONS,
    budgets: MOCK_BUDGETS,
    openingBalancePaise: MOCK_OPENING_BALANCE_PAISE,
    monthKey,
  });
}

export async function getTransactions(
  userId: string,
  filters: TransactionFilters = {},
): Promise<TransactionWithCategory[]> {
  void userId;
  return deriveTransactions(MOCK_TRANSACTIONS, MOCK_CATEGORIES, filters);
}

export async function getCategories(
  userId: string,
): Promise<CategoryWithStats[]> {
  void userId;
  return deriveCategoriesWithStats(MOCK_CATEGORIES, MOCK_TRANSACTIONS);
}

export async function getBudgets(
  userId: string,
  monthKey = MOCK_CURRENT_MONTH,
): Promise<BudgetWithProgress[]> {
  void userId;
  return deriveBudgetsWithProgress(
    MOCK_BUDGETS,
    MOCK_TRANSACTIONS,
    MOCK_CATEGORIES,
    monthKey,
  );
}

export async function getRecurringRules(
  userId: string,
): Promise<RecurringRule[]> {
  void userId;
  return deriveRecurringRules(MOCK_RECURRING_RULES, MOCK_CATEGORIES);
}

export async function getReportsData(
  userId: string,
  monthKey: string | "all" = "all",
): Promise<ReportsData> {
  void userId;
  return deriveReportsData(MOCK_CATEGORIES, MOCK_TRANSACTIONS, monthKey);
}

export async function getUserPreferences(
  userId: string,
): Promise<UserPreferences> {
  void userId;
  return MOCK_USER_PREFERENCES;
}
