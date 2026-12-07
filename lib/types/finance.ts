export type TransactionType = "income" | "expense";

export type RecurrenceFrequency =
  | "daily"
  | "weekly"
  | "biweekly"
  | "monthly"
  | "yearly";

export type CurrencyCode = "INR";

export type BudgetStatus = "on_track" | "warning" | "exceeded";

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
  isArchived: boolean;
}

export type CategorySummary = Pick<Category, "id" | "name" | "color" | "icon">;

export interface CategoryWithStats extends Category {
  transactionCount: number;
  totalAmountPaise: number;
}

export interface Transaction {
  id: string;
  categoryId: string;
  recurringRuleId: string | null;
  type: TransactionType;
  /** Integer monetary amount in paise (₹1.00 = 100 paise). Always > 0. */
  amountPaise: number;
  /** ISO calendar date: YYYY-MM-DD */
  occurredOn: string;
  description: string;
  notes: string | null;
}

export interface TransactionWithCategory extends Transaction {
  category: CategorySummary;
}

export type TransactionSortOption =
  | "date_desc"
  | "date_asc"
  | "amount_desc"
  | "amount_asc";

export interface TransactionFilters {
  query?: string;
  type?: TransactionType | "all";
  categoryId?: string | "all";
  monthKey?: string | "all";
  sortBy?: TransactionSortOption;
}

export interface Budget {
  id: string;
  categoryId: string;
  /** First day of budget month: YYYY-MM-01 */
  month: string;
  /** Integer monthly budget limit in paise. Always > 0. */
  limitPaise: number;
}

export interface BudgetWithProgress {
  id: string;
  month: string;
  category: CategorySummary;
  limitPaise: number;
  spentPaise: number;
  remainingPaise: number;
  percentUsed: number;
  status: BudgetStatus;
}

export interface RecurringRule {
  id: string;
  categoryId: string;
  category: CategorySummary;
  type: TransactionType;
  /** Integer recurring amount in paise. Always > 0. */
  amountPaise: number;
  description: string;
  frequency: RecurrenceFrequency;
  intervalCount: number;
  startDate: string;
  endDate: string | null;
  nextRunDate: string;
  lastRunDate: string | null;
  isActive: boolean;
}

export interface DashboardStats {
  monthKey: string;
  monthLabel: string;
  totalBalancePaise: number;
  totalIncomePaise: number;
  totalExpensesPaise: number;
  monthlySavingsPaise: number;
  savingsRatePercent: number;
  incomeDeltaPercent: number | null;
  expenseDeltaPercent: number | null;
  savingsDeltaPercent: number | null;
}

export interface MonthlyCashflowPoint {
  monthKey: string;
  label: string;
  incomePaise: number;
  expensesPaise: number;
  savingsPaise: number;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  color: string;
  icon: string;
  amountPaise: number;
  percentage: number;
}

export interface DashboardData {
  stats: DashboardStats;
  cashflowSeries: MonthlyCashflowPoint[];
  expenseBreakdown: CategoryBreakdownItem[];
  recentTransactions: TransactionWithCategory[];
  budgetOverview: BudgetWithProgress[];
}

export interface ReportsData {
  months: MonthlyCashflowPoint[];
  topExpenseCategories: CategoryBreakdownItem[];
  totalIncomePaise: number;
  totalExpensesPaise: number;
  netSavingsPaise: number;
  averageMonthlySavingsPaise: number;
  overallSavingsRatePercent: number;
}

export interface FinanceStateSnapshot {
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringRules: Omit<RecurringRule, "category">[];
  preferences: UserPreferences;
  openingBalancePaise: number;
  activeMonthKey: string;
}

export interface UserPreferences {
  currency: CurrencyCode;
  locale: "en-IN";
  monthStartDay: number;
}
