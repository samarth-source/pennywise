"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  calculatePercentageTenths,
  formatINR,
  parseRupeesToPaise,
  subtractPaise,
  sumPaise,
} from "@/lib/format/currency";
import { formatMonthLabel, getMonthKeyFromDate } from "@/lib/format/dates";
import type { BudgetStatus, BudgetWithProgress } from "@/lib/types/finance";
import { useMockFinance } from "@/components/providers/mock-finance-provider";
import { SessionNoticeBanner } from "@/components/layout/session-notice-banner";
import { getCategoryIcon } from "@/components/dashboard/category-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STATUS_META: Record<
  BudgetStatus,
  { label: string; badgeClass: string; barClass: string }
> = {
  on_track: {
    label: "On Track",
    badgeClass:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    barClass: "bg-emerald-500",
  },
  warning: {
    label: "Near Limit",
    badgeClass:
      "border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300",
    barClass: "bg-amber-500",
  },
  exceeded: {
    label: "Exceeded",
    badgeClass:
      "border-red-500/35 bg-red-500/12 text-red-700 dark:text-red-300",
    barClass: "bg-red-600 dark:bg-red-500",
  },
};

function formatPaiseInput(amountPaise: number): string {
  const whole = Math.trunc(amountPaise / 100);
  const frac = String(amountPaise % 100).padStart(2, "0");
  return `${whole}.${frac}`;
}

export function BudgetsView() {
  const { snapshot, getBudgetsForMonth, upsertBudget, deleteBudget } =
    useMockFinance();

  const availableMonths = useMemo(() => {
    const keys = new Set<string>([snapshot.activeMonthKey]);
    for (const tx of snapshot.transactions) {
      keys.add(getMonthKeyFromDate(tx.occurredOn));
    }
    for (const b of snapshot.budgets) {
      keys.add(getMonthKeyFromDate(b.month));
    }
    return Array.from(keys).sort((a, b) => b.localeCompare(a));
  }, [snapshot.activeMonthKey, snapshot.transactions, snapshot.budgets]);

  const [selectedMonth, setSelectedMonth] = useState(snapshot.activeMonthKey);
  const [formOpen, setFormOpen] = useState(false);
  const [editingBudget, setEditingBudget] =
    useState<BudgetWithProgress | null>(null);
  const [deletingBudget, setDeletingBudget] =
    useState<BudgetWithProgress | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [limitRupees, setLimitRupees] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const budgets = useMemo(
    () => getBudgetsForMonth(selectedMonth),
    [getBudgetsForMonth, selectedMonth],
  );

  const expenseCategories = useMemo(
    () =>
      snapshot.categories.filter(
        (c) => !c.isArchived && c.type === "expense",
      ),
    [snapshot.categories],
  );

  const summary = useMemo(() => {
    const totalLimitPaise = sumPaise(budgets.map((b) => b.limitPaise));
    const totalSpentPaise = sumPaise(budgets.map((b) => b.spentPaise));
    const remainingPaise = subtractPaise(totalLimitPaise, totalSpentPaise);
    const overallPercent = calculatePercentageTenths(
      totalSpentPaise,
      totalLimitPaise,
    );
    const alertCount = budgets.filter(
      (b) => b.status === "warning" || b.status === "exceeded",
    ).length;

    return {
      totalLimitPaise,
      totalSpentPaise,
      remainingPaise,
      overallPercent,
      alertCount,
    };
  }, [budgets]);

  const openCreateDialog = () => {
    const budgetedIds = new Set(budgets.map((b) => b.category.id));
    const firstUnbudgeted =
      expenseCategories.find((c) => !budgetedIds.has(c.id)) ??
      expenseCategories[0];

    setEditingBudget(null);
    setCategoryId(firstUnbudgeted?.id ?? "");
    setLimitRupees("");
    setFormError(null);
    setFormOpen(true);
  };

  const openEditDialog = (budget: BudgetWithProgress) => {
    setEditingBudget(budget);
    setCategoryId(budget.category.id);
    setLimitRupees(formatPaiseInput(budget.limitPaise));
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    if (!categoryId) {
      setFormError("Please select an expense category.");
      return;
    }

    let limitPaise: number;
    try {
      limitPaise = parseRupeesToPaise(limitRupees);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Enter a valid INR budget limit.",
      );
      return;
    }

    if (limitPaise <= 0) {
      setFormError("Budget limit must be greater than ₹0.00.");
      return;
    }

    const result = upsertBudget({
      categoryId,
      month: selectedMonth,
      limitPaise,
    });

    if (!result.ok) {
      setFormError(result.error ?? "Unable to save budget.");
      return;
    }

    setFormOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deletingBudget) return;
    deleteBudget(deletingBudget.id);
    setDeletingBudget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Monthly Budgets
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Track category spending limits and get early alerts before exceeding
            targets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-40" aria-label="Select budget month">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableMonths.map((monthKey) => (
                <SelectItem key={monthKey} value={monthKey}>
                  {formatMonthLabel(monthKey, true)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            onClick={openCreateDialog}
            className="gap-2"
            disabled={expenseCategories.length === 0}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Set Budget
          </Button>
        </div>
      </div>

      <SessionNoticeBanner />

      {summary.alertCount > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-900 dark:text-red-200">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
            aria-hidden="true"
          />
          <div>
            <p className="font-medium">
              {summary.alertCount} category budget
              {summary.alertCount > 1 ? "s require" : " requires"} attention in{" "}
              {formatMonthLabel(selectedMonth, true)}
            </p>
            <p className="mt-0.5 text-xs opacity-90">
              Categories at or above 80% utilization show amber warnings;
              exceeded categories appear in muted red.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Total Budgeted
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
              {formatINR(summary.totalLimitPaise)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Total Spent
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-orange-600 dark:text-orange-400">
              {formatINR(summary.totalSpentPaise)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Remaining Budget
            </p>
            <p
              className={cn(
                "mt-1 text-2xl font-bold tabular-nums",
                summary.remainingPaise < 0
                  ? "text-red-600 dark:text-red-400"
                  : "text-emerald-600 dark:text-emerald-400",
              )}
            >
              {formatINR(summary.remainingPaise)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Overall Utilization
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
              {summary.overallPercent.toFixed(1)}%
            </p>
          </CardContent>
        </Card>
      </div>

      {budgets.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm font-medium text-foreground">
              No budgets configured for {formatMonthLabel(selectedMonth, true)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Create a monthly spending limit for any expense category to track
              utilization.
            </p>
            <Button
              type="button"
              size="sm"
              className="mt-4 gap-1.5"
              onClick={openCreateDialog}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Set First Budget
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {budgets.map((budget) => {
            const Icon = getCategoryIcon(budget.category.icon);
            const meta = STATUS_META[budget.status];
            const isOver = budget.remainingPaise < 0;

            return (
              <Card key={budget.id} className="flex flex-col">
                <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: `${budget.category.color}18`,
                        borderColor: `${budget.category.color}35`,
                        color: budget.category.color,
                      }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">
                        {budget.category.name}
                      </CardTitle>
                      <CardDescription>
                        {formatMonthLabel(budget.month, true)}
                      </CardDescription>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Badge
                      variant="outline"
                      className={cn("text-[11px] font-semibold", meta.badgeClass)}
                    >
                      {meta.label}
                    </Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`Edit ${budget.category.name} budget`}
                      onClick={() => openEditDialog(budget)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Delete ${budget.category.name} budget`}
                      onClick={() => setDeletingBudget(budget)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 pt-0">
                  <Progress
                    value={Math.min(100, budget.percentUsed)}
                    indicatorClassName={meta.barClass}
                    aria-label={`${budget.category.name} budget progress`}
                  />

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">Spent</p>
                      <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                        {formatINR(budget.spentPaise)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Limit</p>
                      <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                        {formatINR(budget.limitPaise)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-muted-foreground">
                        {isOver ? "Over By" : "Remaining"}
                      </p>
                      <p
                        className={cn(
                          "mt-0.5 font-semibold tabular-nums",
                          isOver
                            ? "text-red-600 dark:text-red-400"
                            : "text-emerald-600 dark:text-emerald-400",
                        )}
                      >
                        {formatINR(Math.abs(budget.remainingPaise))}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t pt-2.5 text-xs text-muted-foreground">
                    <span>Utilization</span>
                    <span className="font-semibold tabular-nums text-foreground">
                      {budget.percentUsed.toFixed(1)}%
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Budget Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingBudget ? "Edit Monthly Budget" : "Set Monthly Budget"}
            </DialogTitle>
            <DialogDescription>
              Configure an INR spending cap for{" "}
              {formatMonthLabel(selectedMonth, true)}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="budget-category">Expense Category</Label>
              <Select
                value={categoryId}
                onValueChange={setCategoryId}
                disabled={Boolean(editingBudget)}
              >
                <SelectTrigger id="budget-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {expenseCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="budget-limit">Monthly Limit (₹ INR)</Label>
              <Input
                id="budget-limit"
                type="text"
                inputMode="decimal"
                required
                placeholder="e.g. 10000.00"
                value={limitRupees}
                onChange={(e) => setLimitRupees(e.target.value)}
              />
            </div>

            {formError && (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                {formError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editingBudget ? "Save Limit" : "Save Budget"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Budget Confirmation */}
      <Dialog
        open={Boolean(deletingBudget)}
        onOpenChange={(open) => {
          if (!open) setDeletingBudget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Budget</DialogTitle>
            <DialogDescription>
              Remove the monthly budget limit for{" "}
              <span className="font-medium text-foreground">
                {deletingBudget?.category.name}
              </span>{" "}
              in{" "}
              {deletingBudget
                ? formatMonthLabel(deletingBudget.month, true)
                : ""}
              ? Transactions in this category will remain untouched.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingBudget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
            >
              Delete Budget
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
