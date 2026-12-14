"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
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
import { assertSafePaise } from "@/lib/format/currency";
import { toMonthStartDate } from "@/lib/format/dates";
import type {
  BudgetWithProgress,
  Category,
  CategoryWithStats,
  DashboardData,
  FinanceStateSnapshot,
  RecurrenceFrequency,
  RecurringRule,
  ReportsData,
  Transaction,
  TransactionFilters,
  TransactionType,
  TransactionWithCategory,
  UserPreferences,
} from "@/lib/types/finance";

export interface TransactionInput {
  categoryId: string;
  type: TransactionType;
  amountPaise: number;
  occurredOn: string;
  description: string;
  notes: string | null;
}

export interface BudgetInput {
  categoryId: string;
  month: string;
  limitPaise: number;
}

export interface CategoryInput {
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
}

export interface RecurringRuleInput {
  categoryId: string;
  type: TransactionType;
  amountPaise: number;
  description: string;
  frequency: RecurrenceFrequency;
  intervalCount: number;
  startDate: string;
  endDate: string | null;
  nextRunDate: string;
  isActive: boolean;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

interface MockFinanceContextValue {
  snapshot: FinanceStateSnapshot;
  hasSessionChanges: boolean;
  dashboardData: DashboardData;
  categoriesWithStats: CategoryWithStats[];
  recurringRules: RecurringRule[];
  getFilteredTransactions: (
    filters?: TransactionFilters,
  ) => TransactionWithCategory[];
  getBudgetsForMonth: (monthKey?: string) => BudgetWithProgress[];
  getReportsForPeriod: (monthKey?: string | "all") => ReportsData;
  addTransaction: (input: TransactionInput) => ActionResult;
  updateTransaction: (id: string, input: TransactionInput) => ActionResult;
  deleteTransaction: (id: string) => void;
  upsertBudget: (input: BudgetInput) => ActionResult;
  deleteBudget: (id: string) => void;
  addCategory: (input: CategoryInput) => ActionResult;
  updateCategory: (id: string, input: CategoryInput) => ActionResult;
  deleteCategory: (id: string) => ActionResult;
  reassignAndDeleteCategory: (
    sourceId: string,
    targetId: string,
  ) => ActionResult;
  addRecurringRule: (input: RecurringRuleInput) => ActionResult;
  updateRecurringRule: (id: string, input: RecurringRuleInput) => ActionResult;
  toggleRecurringRule: (id: string) => void;
  deleteRecurringRule: (id: string) => void;
  updatePreferences: (prefs: Partial<UserPreferences>) => void;
  resetDemoData: () => void;
}

function createInitialSnapshot(): FinanceStateSnapshot {
  return {
    categories: MOCK_CATEGORIES.map((c) => ({ ...c })),
    transactions: MOCK_TRANSACTIONS.map((t) => ({ ...t })),
    budgets: MOCK_BUDGETS.map((b) => ({ ...b })),
    recurringRules: MOCK_RECURRING_RULES.map((r) => ({ ...r })),
    preferences: { ...MOCK_USER_PREFERENCES },
    openingBalancePaise: MOCK_OPENING_BALANCE_PAISE,
    activeMonthKey: MOCK_CURRENT_MONTH,
  };
}

function generateSessionId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const MockFinanceContext = createContext<MockFinanceContextValue | null>(null);

export function MockFinanceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [snapshot, setSnapshot] = useState<FinanceStateSnapshot>(
    createInitialSnapshot,
  );
  const [hasSessionChanges, setHasSessionChanges] = useState(false);

  const dashboardData = useMemo(
    () =>
      deriveDashboardData({
        categories: snapshot.categories,
        transactions: snapshot.transactions,
        budgets: snapshot.budgets,
        openingBalancePaise: snapshot.openingBalancePaise,
        monthKey: snapshot.activeMonthKey,
      }),
    [snapshot],
  );

  const categoriesWithStats = useMemo(
    () => deriveCategoriesWithStats(snapshot.categories, snapshot.transactions),
    [snapshot.categories, snapshot.transactions],
  );

  const recurringRules = useMemo(
    () => deriveRecurringRules(snapshot.recurringRules, snapshot.categories),
    [snapshot.recurringRules, snapshot.categories],
  );

  const getFilteredTransactions = useCallback(
    (filters: TransactionFilters = {}) =>
      deriveTransactions(snapshot.transactions, snapshot.categories, filters),
    [snapshot.transactions, snapshot.categories],
  );

  const getBudgetsForMonth = useCallback(
    (monthKey = snapshot.activeMonthKey) =>
      deriveBudgetsWithProgress(
        snapshot.budgets,
        snapshot.transactions,
        snapshot.categories,
        monthKey,
      ),
    [
      snapshot.budgets,
      snapshot.transactions,
      snapshot.categories,
      snapshot.activeMonthKey,
    ],
  );

  const getReportsForPeriod = useCallback(
    (monthKey: string | "all" = "all") =>
      deriveReportsData(snapshot.categories, snapshot.transactions, monthKey),
    [snapshot.categories, snapshot.transactions],
  );

  const addTransaction = useCallback((input: TransactionInput): ActionResult => {
    try {
      assertSafePaise(input.amountPaise, "transaction amount");
      if (input.amountPaise <= 0) {
        return { ok: false, error: "Amount must be greater than ₹0.00." };
      }
      const nextTx: Transaction = {
        id: generateSessionId("tx"),
        categoryId: input.categoryId,
        recurringRuleId: null,
        type: input.type,
        amountPaise: input.amountPaise,
        occurredOn: input.occurredOn,
        description: input.description.trim(),
        notes: input.notes?.trim() ? input.notes.trim() : null,
      };
      setSnapshot((prev) => ({
        ...prev,
        transactions: [nextTx, ...prev.transactions],
      }));
      setHasSessionChanges(true);
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error ? error.message : "Invalid transaction input.",
      };
    }
  }, []);

  const updateTransaction = useCallback(
    (id: string, input: TransactionInput): ActionResult => {
      try {
        assertSafePaise(input.amountPaise, "transaction amount");
        if (input.amountPaise <= 0) {
          return { ok: false, error: "Amount must be greater than ₹0.00." };
        }
        setSnapshot((prev) => ({
          ...prev,
          transactions: prev.transactions.map((tx) =>
            tx.id === id
              ? {
                  ...tx,
                  categoryId: input.categoryId,
                  type: input.type,
                  amountPaise: input.amountPaise,
                  occurredOn: input.occurredOn,
                  description: input.description.trim(),
                  notes: input.notes?.trim() ? input.notes.trim() : null,
                }
              : tx,
          ),
        }));
        setHasSessionChanges(true);
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error:
            error instanceof Error
              ? error.message
              : "Invalid transaction input.",
        };
      }
    },
    [],
  );

  const deleteTransaction = useCallback((id: string) => {
    setSnapshot((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => tx.id !== id),
    }));
    setHasSessionChanges(true);
  }, []);

  const upsertBudget = useCallback((input: BudgetInput): ActionResult => {
    try {
      assertSafePaise(input.limitPaise, "budget limit");
      if (input.limitPaise <= 0) {
        return { ok: false, error: "Budget limit must be greater than ₹0.00." };
      }
      const normalizedMonth = toMonthStartDate(input.month);
      setSnapshot((prev) => {
        const existingIndex = prev.budgets.findIndex(
          (b) =>
            b.categoryId === input.categoryId && b.month === normalizedMonth,
        );
        if (existingIndex >= 0) {
          const updated = [...prev.budgets];
          updated[existingIndex] = {
            ...updated[existingIndex],
            limitPaise: input.limitPaise,
          };
          return { ...prev, budgets: updated };
        }
        return {
          ...prev,
          budgets: [
            ...prev.budgets,
            {
              id: generateSessionId("bud"),
              categoryId: input.categoryId,
              month: normalizedMonth,
              limitPaise: input.limitPaise,
            },
          ],
        };
      });
      setHasSessionChanges(true);
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : "Invalid budget limit.",
      };
    }
  }, []);

  const deleteBudget = useCallback((id: string) => {
    setSnapshot((prev) => ({
      ...prev,
      budgets: prev.budgets.filter((b) => b.id !== id),
    }));
    setHasSessionChanges(true);
  }, []);

  const addCategory = useCallback(
    (input: CategoryInput): ActionResult => {
      const normalizedName = input.name.trim();
      if (!normalizedName) {
        return { ok: false, error: "Category name is required." };
      }
      const duplicate = snapshot.categories.some(
        (c) =>
          c.type === input.type &&
          c.name.trim().toLowerCase() === normalizedName.toLowerCase(),
      );
      if (duplicate) {
        return {
          ok: false,
          error: `A ${input.type} category named "${normalizedName}" already exists.`,
        };
      }
      const nextCategory: Category = {
        id: generateSessionId("cat"),
        name: normalizedName,
        type: input.type,
        color: input.color,
        icon: input.icon,
        isArchived: false,
      };
      setSnapshot((prev) => ({
        ...prev,
        categories: [...prev.categories, nextCategory],
      }));
      setHasSessionChanges(true);
      return { ok: true };
    },
    [snapshot.categories],
  );

  const updateCategory = useCallback(
    (id: string, input: CategoryInput): ActionResult => {
      const normalizedName = input.name.trim();
      if (!normalizedName) {
        return { ok: false, error: "Category name is required." };
      }
      const duplicate = snapshot.categories.some(
        (c) =>
          c.id !== id &&
          c.type === input.type &&
          c.name.trim().toLowerCase() === normalizedName.toLowerCase(),
      );
      if (duplicate) {
        return {
          ok: false,
          error: `Another ${input.type} category named "${normalizedName}" already exists.`,
        };
      }
      setSnapshot((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === id
            ? {
                ...c,
                name: normalizedName,
                color: input.color,
                icon: input.icon,
              }
            : c,
        ),
      }));
      setHasSessionChanges(true);
      return { ok: true };
    },
    [snapshot.categories],
  );

  const deleteCategory = useCallback(
    (id: string): ActionResult => {
      const txCount = snapshot.transactions.filter(
        (tx) => tx.categoryId === id,
      ).length;
      const budgetCount = snapshot.budgets.filter(
        (b) => b.categoryId === id,
      ).length;
      const ruleCount = snapshot.recurringRules.filter(
        (r) => r.categoryId === id,
      ).length;

      if (txCount > 0 || budgetCount > 0 || ruleCount > 0) {
        return {
          ok: false,
          error: `This category is referenced by ${txCount} transaction(s), ${budgetCount} budget(s), and ${ruleCount} recurring rule(s). Reassign linked items before deleting.`,
        };
      }

      setSnapshot((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
      }));
      setHasSessionChanges(true);
      return { ok: true };
    },
    [snapshot.transactions, snapshot.budgets, snapshot.recurringRules],
  );

  const reassignAndDeleteCategory = useCallback(
    (sourceId: string, targetId: string): ActionResult => {
      if (sourceId === targetId) {
        return {
          ok: false,
          error: "Replacement category must be different from the deleted one.",
        };
      }
      const source = snapshot.categories.find((c) => c.id === sourceId);
      const target = snapshot.categories.find((c) => c.id === targetId);
      if (!source || !target) {
        return { ok: false, error: "Selected category was not found." };
      }
      if (source.type !== target.type) {
        return {
          ok: false,
          error: "Replacement category must have the same type (income/expense).",
        };
      }

      setSnapshot((prev) => {
        const reassignedTransactions = prev.transactions.map((tx) =>
          tx.categoryId === sourceId ? { ...tx, categoryId: targetId } : tx,
        );
        const reassignedRules = prev.recurringRules.map((rule) =>
          rule.categoryId === sourceId
            ? { ...rule, categoryId: targetId }
            : rule,
        );
        // Merge or reassign monthly budgets without creating duplicate (categoryId, month) entries
        const nextBudgets = [...prev.budgets];
        const remainingBudgets: typeof prev.budgets = [];
        for (const b of nextBudgets) {
          if (b.categoryId !== sourceId) {
            remainingBudgets.push(b);
            continue;
          }
          const existingTargetIdx = nextBudgets.findIndex(
            (other) =>
              other.categoryId === targetId && other.month === b.month,
          );
          if (existingTargetIdx === -1) {
            remainingBudgets.push({ ...b, categoryId: targetId });
          }
        }

        return {
          ...prev,
          categories: prev.categories.filter((c) => c.id !== sourceId),
          transactions: reassignedTransactions,
          recurringRules: reassignedRules,
          budgets: remainingBudgets,
        };
      });
      setHasSessionChanges(true);
      return { ok: true };
    },
    [snapshot.categories],
  );

  const addRecurringRule = useCallback(
    (input: RecurringRuleInput): ActionResult => {
      try {
        assertSafePaise(input.amountPaise, "recurring amount");
        if (input.amountPaise <= 0) {
          return { ok: false, error: "Amount must be greater than ₹0.00." };
        }
        const nextRule = {
          id: generateSessionId("rec"),
          categoryId: input.categoryId,
          type: input.type,
          amountPaise: input.amountPaise,
          description: input.description.trim(),
          frequency: input.frequency,
          intervalCount: Math.max(1, Math.trunc(input.intervalCount)),
          startDate: input.startDate,
          endDate: input.endDate,
          nextRunDate: input.nextRunDate,
          lastRunDate: null,
          isActive: input.isActive,
        };
        setSnapshot((prev) => ({
          ...prev,
          recurringRules: [nextRule, ...prev.recurringRules],
        }));
        setHasSessionChanges(true);
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error:
            error instanceof Error
              ? error.message
              : "Invalid recurring rule input.",
        };
      }
    },
    [],
  );

  const updateRecurringRule = useCallback(
    (id: string, input: RecurringRuleInput): ActionResult => {
      try {
        assertSafePaise(input.amountPaise, "recurring amount");
        if (input.amountPaise <= 0) {
          return { ok: false, error: "Amount must be greater than ₹0.00." };
        }
        setSnapshot((prev) => ({
          ...prev,
          recurringRules: prev.recurringRules.map((rule) =>
            rule.id === id
              ? {
                  ...rule,
                  categoryId: input.categoryId,
                  type: input.type,
                  amountPaise: input.amountPaise,
                  description: input.description.trim(),
                  frequency: input.frequency,
                  intervalCount: Math.max(1, Math.trunc(input.intervalCount)),
                  startDate: input.startDate,
                  endDate: input.endDate,
                  nextRunDate: input.nextRunDate,
                  isActive: input.isActive,
                }
              : rule,
          ),
        }));
        setHasSessionChanges(true);
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error:
            error instanceof Error
              ? error.message
              : "Invalid recurring rule input.",
        };
      }
    },
    [],
  );

  const toggleRecurringRule = useCallback((id: string) => {
    setSnapshot((prev) => ({
      ...prev,
      recurringRules: prev.recurringRules.map((rule) =>
        rule.id === id ? { ...rule, isActive: !rule.isActive } : rule,
      ),
    }));
    setHasSessionChanges(true);
  }, []);

  const deleteRecurringRule = useCallback((id: string) => {
    setSnapshot((prev) => ({
      ...prev,
      recurringRules: prev.recurringRules.filter((rule) => rule.id !== id),
    }));
    setHasSessionChanges(true);
  }, []);

  const updatePreferences = useCallback((prefs: Partial<UserPreferences>) => {
    setSnapshot((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...prefs },
    }));
    setHasSessionChanges(true);
  }, []);

  const resetDemoData = useCallback(() => {
    setSnapshot(createInitialSnapshot());
    setHasSessionChanges(false);
  }, []);

  const value = useMemo<MockFinanceContextValue>(
    () => ({
      snapshot,
      hasSessionChanges,
      dashboardData,
      categoriesWithStats,
      recurringRules,
      getFilteredTransactions,
      getBudgetsForMonth,
      getReportsForPeriod,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      upsertBudget,
      deleteBudget,
      addCategory,
      updateCategory,
      deleteCategory,
      reassignAndDeleteCategory,
      addRecurringRule,
      updateRecurringRule,
      toggleRecurringRule,
      deleteRecurringRule,
      updatePreferences,
      resetDemoData,
    }),
    [
      snapshot,
      hasSessionChanges,
      dashboardData,
      categoriesWithStats,
      recurringRules,
      getFilteredTransactions,
      getBudgetsForMonth,
      getReportsForPeriod,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      upsertBudget,
      deleteBudget,
      addCategory,
      updateCategory,
      deleteCategory,
      reassignAndDeleteCategory,
      addRecurringRule,
      updateRecurringRule,
      toggleRecurringRule,
      deleteRecurringRule,
      updatePreferences,
      resetDemoData,
    ],
  );

  return (
    <MockFinanceContext.Provider value={value}>
      {children}
    </MockFinanceContext.Provider>
  );
}

export function useMockFinance(): MockFinanceContextValue {
  const ctx = useContext(MockFinanceContext);
  if (!ctx) {
    throw new Error("useMockFinance must be used within MockFinanceProvider");
  }
  return ctx;
}
