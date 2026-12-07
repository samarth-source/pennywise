import {
  calculatePercentDelta,
  calculatePercentageTenths,
  subtractPaise,
  sumPaise,
} from "@/lib/format/currency";
import {
  formatMonthLabel,
  formatMonthShort,
  getMonthKeyFromDate,
  toMonthStartDate,
} from "@/lib/format/dates";
import type {
  Budget,
  BudgetStatus,
  BudgetWithProgress,
  Category,
  CategoryBreakdownItem,
  CategorySummary,
  CategoryWithStats,
  DashboardData,
  MonthlyCashflowPoint,
  RecurringRule,
  ReportsData,
  Transaction,
  TransactionFilters,
  TransactionWithCategory,
} from "@/lib/types/finance";

const FALLBACK_CATEGORY: CategorySummary = {
  id: "cat-uncategorized",
  name: "Uncategorized",
  color: "#78716c",
  icon: "circle-dot",
};

export function buildCategoryMap(categories: Category[]): Map<string, Category> {
  return new Map(categories.map((category) => [category.id, category]));
}

export function toCategorySummary(
  category: Category | undefined,
): CategorySummary {
  if (!category) {
    return FALLBACK_CATEGORY;
  }
  return {
    id: category.id,
    name: category.name,
    color: category.color,
    icon: category.icon,
  };
}

export function hydrateTransactions(
  transactions: Transaction[],
  categories: Category[],
): TransactionWithCategory[] {
  const categoryMap = buildCategoryMap(categories);
  return [...transactions]
    .sort((a, b) => {
      if (a.occurredOn !== b.occurredOn) {
        return b.occurredOn.localeCompare(a.occurredOn);
      }
      return b.id.localeCompare(a.id);
    })
    .map((tx) => ({
      ...tx,
      category: toCategorySummary(categoryMap.get(tx.categoryId)),
    }));
}

export function getPreviousMonthKey(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (month === 1) {
    return `${year - 1}-12`;
  }
  return `${year}-${String(month - 1).padStart(2, "0")}`;
}

export function computeMonthlyCashflowSeries(
  transactions: TransactionWithCategory[],
): MonthlyCashflowPoint[] {
  const monthKeys = Array.from(
    new Set(transactions.map((tx) => getMonthKeyFromDate(tx.occurredOn))),
  ).sort();

  return monthKeys.map((monthKey) => {
    const monthTx = transactions.filter(
      (tx) => getMonthKeyFromDate(tx.occurredOn) === monthKey,
    );
    const incomePaise = sumPaise(
      monthTx.filter((tx) => tx.type === "income").map((tx) => tx.amountPaise),
    );
    const expensesPaise = sumPaise(
      monthTx.filter((tx) => tx.type === "expense").map((tx) => tx.amountPaise),
    );
    return {
      monthKey,
      label: formatMonthShort(monthKey),
      incomePaise,
      expensesPaise,
      savingsPaise: subtractPaise(incomePaise, expensesPaise),
    };
  });
}

export function computeExpenseBreakdown(
  transactions: TransactionWithCategory[],
  monthKey?: string,
): CategoryBreakdownItem[] {
  const scoped = transactions.filter((tx) => {
    if (tx.type !== "expense") return false;
    if (!monthKey || monthKey === "all") return true;
    return getMonthKeyFromDate(tx.occurredOn) === monthKey;
  });

  const totalExpensesPaise = sumPaise(scoped.map((tx) => tx.amountPaise));
  const grouped = new Map<
    string,
    { category: CategorySummary; amountPaise: number }
  >();

  for (const tx of scoped) {
    const existing = grouped.get(tx.categoryId);
    if (existing) {
      existing.amountPaise = sumPaise([existing.amountPaise, tx.amountPaise]);
    } else {
      grouped.set(tx.categoryId, {
        category: tx.category,
        amountPaise: tx.amountPaise,
      });
    }
  }

  return Array.from(grouped.values())
    .sort((a, b) => b.amountPaise - a.amountPaise)
    .map(({ category, amountPaise }) => ({
      categoryId: category.id,
      name: category.name,
      color: category.color,
      icon: category.icon,
      amountPaise,
      percentage: calculatePercentageTenths(amountPaise, totalExpensesPaise),
    }));
}

export function computeBudgetStatus(
  spentPaise: number,
  limitPaise: number,
): BudgetStatus {
  if (spentPaise > limitPaise) {
    return "exceeded";
  }
  if (spentPaise * 10 >= limitPaise * 8) {
    return "warning";
  }
  return "on_track";
}

export function deriveBudgetsWithProgress(
  budgets: Budget[],
  transactions: Transaction[],
  categories: Category[],
  monthKey: string,
): BudgetWithProgress[] {
  const categoryMap = buildCategoryMap(categories);
  const normalizedMonth = toMonthStartDate(monthKey);

  const monthExpenses = transactions.filter(
    (tx) =>
      tx.type === "expense" &&
      getMonthKeyFromDate(tx.occurredOn) === monthKey,
  );

  return budgets
    .filter((budget) => budget.month === normalizedMonth)
    .map((budget) => {
      const spentPaise = sumPaise(
        monthExpenses
          .filter((tx) => tx.categoryId === budget.categoryId)
          .map((tx) => tx.amountPaise),
      );
      const remainingPaise = subtractPaise(budget.limitPaise, spentPaise);
      const percentUsed = calculatePercentageTenths(
        spentPaise,
        budget.limitPaise,
      );

      return {
        id: budget.id,
        month: budget.month,
        category: toCategorySummary(categoryMap.get(budget.categoryId)),
        limitPaise: budget.limitPaise,
        spentPaise,
        remainingPaise,
        percentUsed,
        status: computeBudgetStatus(spentPaise, budget.limitPaise),
      };
    })
    .sort((a, b) => b.percentUsed - a.percentUsed);
}

export function deriveDashboardData(params: {
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  openingBalancePaise: number;
  monthKey: string;
}): DashboardData {
  const { categories, transactions, budgets, openingBalancePaise, monthKey } =
    params;

  const allTransactions = hydrateTransactions(transactions, categories);

  const allIncomePaise = sumPaise(
    allTransactions
      .filter((tx) => tx.type === "income")
      .map((tx) => tx.amountPaise),
  );
  const allExpensesPaise = sumPaise(
    allTransactions
      .filter((tx) => tx.type === "expense")
      .map((tx) => tx.amountPaise),
  );

  const totalBalancePaise = subtractPaise(
    sumPaise([openingBalancePaise, allIncomePaise]),
    allExpensesPaise,
  );

  const cashflowSeries = computeMonthlyCashflowSeries(allTransactions);
  const currentMonthPoint = cashflowSeries.find(
    (point) => point.monthKey === monthKey,
  ) ?? {
    monthKey,
    label: formatMonthShort(monthKey),
    incomePaise: 0,
    expensesPaise: 0,
    savingsPaise: 0,
  };

  const prevMonthKey = getPreviousMonthKey(monthKey);
  const prevMonthPoint = cashflowSeries.find(
    (point) => point.monthKey === prevMonthKey,
  );

  const budgetOverview = deriveBudgetsWithProgress(
    budgets,
    transactions,
    categories,
    monthKey,
  );

  return {
    stats: {
      monthKey,
      monthLabel: formatMonthLabel(monthKey, true),
      totalBalancePaise,
      totalIncomePaise: currentMonthPoint.incomePaise,
      totalExpensesPaise: currentMonthPoint.expensesPaise,
      monthlySavingsPaise: currentMonthPoint.savingsPaise,
      savingsRatePercent: calculatePercentageTenths(
        Math.max(0, currentMonthPoint.savingsPaise),
        currentMonthPoint.incomePaise,
      ),
      incomeDeltaPercent: prevMonthPoint
        ? calculatePercentDelta(
            currentMonthPoint.incomePaise,
            prevMonthPoint.incomePaise,
          )
        : null,
      expenseDeltaPercent: prevMonthPoint
        ? calculatePercentDelta(
            currentMonthPoint.expensesPaise,
            prevMonthPoint.expensesPaise,
          )
        : null,
      savingsDeltaPercent: prevMonthPoint
        ? calculatePercentDelta(
            currentMonthPoint.savingsPaise,
            prevMonthPoint.savingsPaise,
          )
        : null,
    },
    cashflowSeries,
    expenseBreakdown: computeExpenseBreakdown(allTransactions, monthKey),
    recentTransactions: allTransactions.slice(0, 5),
    budgetOverview,
  };
}

export function deriveTransactions(
  transactions: Transaction[],
  categories: Category[],
  filters: TransactionFilters = {},
): TransactionWithCategory[] {
  const hydrated = hydrateTransactions(transactions, categories);
  const query = filters.query?.trim().toLowerCase() ?? "";

  const filtered = hydrated.filter((tx) => {
    if (filters.type && filters.type !== "all" && tx.type !== filters.type) {
      return false;
    }
    if (
      filters.categoryId &&
      filters.categoryId !== "all" &&
      tx.categoryId !== filters.categoryId
    ) {
      return false;
    }
    if (
      filters.monthKey &&
      filters.monthKey !== "all" &&
      getMonthKeyFromDate(tx.occurredOn) !== filters.monthKey
    ) {
      return false;
    }
    if (query) {
      const haystack = `${tx.description} ${tx.category.name} ${tx.notes ?? ""}`.toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });

  switch (filters.sortBy) {
    case "date_asc":
      return [...filtered].sort((a, b) =>
        a.occurredOn !== b.occurredOn
          ? a.occurredOn.localeCompare(b.occurredOn)
          : a.id.localeCompare(b.id),
      );
    case "amount_desc":
      return [...filtered].sort((a, b) => b.amountPaise - a.amountPaise);
    case "amount_asc":
      return [...filtered].sort((a, b) => a.amountPaise - b.amountPaise);
    case "date_desc":
    default:
      return filtered;
  }
}

export function deriveCategoriesWithStats(
  categories: Category[],
  transactions: Transaction[],
): CategoryWithStats[] {
  return categories.map((category) => {
    const matching = transactions.filter(
      (tx) => tx.categoryId === category.id,
    );
    return {
      ...category,
      transactionCount: matching.length,
      totalAmountPaise: sumPaise(matching.map((tx) => tx.amountPaise)),
    };
  });
}

export function deriveRecurringRules(
  rules: Omit<RecurringRule, "category">[],
  categories: Category[],
): RecurringRule[] {
  const categoryMap = buildCategoryMap(categories);
  return rules.map((rule) => ({
    ...rule,
    category: toCategorySummary(categoryMap.get(rule.categoryId)),
  }));
}

export function deriveReportsData(
  categories: Category[],
  transactions: Transaction[],
  monthKey: string | "all" = "all",
): ReportsData {
  const allTransactions = hydrateTransactions(transactions, categories);
  const allMonths = computeMonthlyCashflowSeries(allTransactions);

  const scopedMonths =
    monthKey === "all"
      ? allMonths
      : allMonths.filter((point) => point.monthKey === monthKey);

  const totalIncomePaise = sumPaise(scopedMonths.map((m) => m.incomePaise));
  const totalExpensesPaise = sumPaise(scopedMonths.map((m) => m.expensesPaise));
  const netSavingsPaise = subtractPaise(totalIncomePaise, totalExpensesPaise);
  const averageMonthlySavingsPaise =
    scopedMonths.length > 0
      ? Math.trunc(netSavingsPaise / scopedMonths.length)
      : 0;

  return {
    months: allMonths,
    topExpenseCategories: computeExpenseBreakdown(allTransactions, monthKey),
    totalIncomePaise,
    totalExpensesPaise,
    netSavingsPaise,
    averageMonthlySavingsPaise,
    overallSavingsRatePercent: calculatePercentageTenths(
      Math.max(0, netSavingsPaise),
      totalIncomePaise,
    ),
  };
}
