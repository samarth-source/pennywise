"use client";

import { useMemo, useState } from "react";
import {
  CalendarClock,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  formatINR,
  parseRupeesToPaise,
  sumPaise,
} from "@/lib/format/currency";
import { formatDisplayDate } from "@/lib/format/dates";
import type {
  RecurrenceFrequency,
  RecurringRule,
  TransactionType,
} from "@/lib/types/finance";
import { useMockFinance } from "@/components/providers/mock-finance-provider";
import { SessionNoticeBanner } from "@/components/layout/session-notice-banner";
import { getCategoryIcon } from "@/components/dashboard/category-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface RecurringFormState {
  description: string;
  type: TransactionType;
  categoryId: string;
  amountRupees: string;
  frequency: RecurrenceFrequency;
  intervalCount: string;
  startDate: string;
  endDate: string;
  nextRunDate: string;
  isActive: boolean;
}

const FREQUENCY_LABELS: Record<RecurrenceFrequency, string> = {
  daily: "Daily",
  weekly: "Weekly",
  biweekly: "Every 2 Weeks",
  monthly: "Monthly",
  yearly: "Yearly",
};

function formatCadence(
  frequency: RecurrenceFrequency,
  intervalCount: number,
): string {
  if (intervalCount <= 1) {
    return FREQUENCY_LABELS[frequency];
  }
  const unitMap: Record<RecurrenceFrequency, string> = {
    daily: "days",
    weekly: "weeks",
    biweekly: "biweekly cycles",
    monthly: "months",
    yearly: "years",
  };
  return `Every ${intervalCount} ${unitMap[frequency]}`;
}

function formatPaiseInput(amountPaise: number): string {
  const whole = Math.trunc(amountPaise / 100);
  const frac = String(amountPaise % 100).padStart(2, "0");
  return `${whole}.${frac}`;
}

export function RecurringView() {
  const {
    snapshot,
    recurringRules,
    addRecurringRule,
    updateRecurringRule,
    toggleRecurringRule,
    deleteRecurringRule,
  } = useMockFinance();

  const [formOpen, setFormOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<RecurringRule | null>(null);
  const [deletingRule, setDeletingRule] = useState<RecurringRule | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [formState, setFormState] = useState<RecurringFormState>({
    description: "",
    type: "expense",
    categoryId: "",
    amountRupees: "",
    frequency: "monthly",
    intervalCount: "1",
    startDate: "2026-12-01",
    endDate: "",
    nextRunDate: "2027-01-01",
    isActive: true,
  });

  const summary = useMemo(() => {
    const active = recurringRules.filter((r) => r.isActive);
    const activeIncomePaise = sumPaise(
      active.filter((r) => r.type === "income").map((r) => r.amountPaise),
    );
    const activeExpensePaise = sumPaise(
      active.filter((r) => r.type === "expense").map((r) => r.amountPaise),
    );
    return {
      activeCount: active.length,
      pausedCount: recurringRules.length - active.length,
      activeIncomePaise,
      activeExpensePaise,
    };
  }, [recurringRules]);

  const categoriesForType = useMemo(
    () =>
      snapshot.categories.filter(
        (c) => !c.isArchived && c.type === formState.type,
      ),
    [snapshot.categories, formState.type],
  );

  const openAddDialog = () => {
    const defaultCategory = snapshot.categories.find(
      (c) => !c.isArchived && c.type === "expense",
    );
    setEditingRule(null);
    setFormError(null);
    setFormState({
      description: "",
      type: "expense",
      categoryId: defaultCategory?.id ?? "",
      amountRupees: "",
      frequency: "monthly",
      intervalCount: "1",
      startDate: "2026-12-01",
      endDate: "",
      nextRunDate: "2027-01-01",
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEditDialog = (rule: RecurringRule) => {
    setEditingRule(rule);
    setFormError(null);
    setFormState({
      description: rule.description,
      type: rule.type,
      categoryId: rule.categoryId,
      amountRupees: formatPaiseInput(rule.amountPaise),
      frequency: rule.frequency,
      intervalCount: String(rule.intervalCount),
      startDate: rule.startDate,
      endDate: rule.endDate ?? "",
      nextRunDate: rule.nextRunDate,
      isActive: rule.isActive,
    });
    setFormOpen(true);
  };

  const handleTypeChange = (nextType: TransactionType) => {
    const firstMatch = snapshot.categories.find(
      (c) => !c.isArchived && c.type === nextType,
    );
    setFormState((prev) => ({
      ...prev,
      type: nextType,
      categoryId: firstMatch?.id ?? "",
    }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const description = formState.description.trim();
    if (description.length < 2 || description.length > 200) {
      setFormError("Description must be between 2 and 200 characters.");
      return;
    }

    if (!formState.categoryId) {
      setFormError("Please select a category.");
      return;
    }

    let amountPaise: number;
    try {
      amountPaise = parseRupeesToPaise(formState.amountRupees);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Enter a valid INR amount.",
      );
      return;
    }

    if (amountPaise <= 0) {
      setFormError("Amount must be greater than ₹0.00.");
      return;
    }

    const intervalCount = Number(formState.intervalCount);
    if (!Number.isInteger(intervalCount) || intervalCount < 1) {
      setFormError("Repeat interval must be a whole number of 1 or more.");
      return;
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(formState.startDate) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(formState.nextRunDate)
    ) {
      setFormError("Please provide valid start and next due dates.");
      return;
    }

    if (formState.endDate && formState.endDate < formState.startDate) {
      setFormError("End date cannot be earlier than start date.");
      return;
    }

    const payload = {
      description,
      type: formState.type,
      categoryId: formState.categoryId,
      amountPaise,
      frequency: formState.frequency,
      intervalCount,
      startDate: formState.startDate,
      endDate: formState.endDate || null,
      nextRunDate: formState.nextRunDate,
      isActive: formState.isActive,
    };

    const res = editingRule
      ? updateRecurringRule(editingRule.id, payload)
      : addRecurringRule(payload);

    if (!res.ok) {
      setFormError(res.error ?? "Unable to save recurring rule.");
      return;
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Recurring Rules
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage scheduled income and expense templates separately from your
            completed transactions ledger.
          </p>
        </div>

        <Button
          type="button"
          onClick={openAddDialog}
          className="gap-2 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Recurring Rule
        </Button>
      </div>

      <SessionNoticeBanner />

      <div className="flex items-start gap-3 rounded-lg border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        <CalendarClock
          className="mt-0.5 h-4 w-4 shrink-0 text-primary"
          aria-hidden="true"
        />
        <p>
          <strong className="text-foreground">
            Scheduled Templates vs. Completed Entries:
          </strong>{" "}
          Rules listed here represent planned recurring schedules (such as
          salary, rent, or subscriptions). Completed historical entries live in{" "}
          <span className="font-medium text-foreground">Transactions</span>.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Active Schedules
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
              {summary.activeCount}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                ({summary.pausedCount} paused)
              </span>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Scheduled Income (Per Cycle)
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatINR(summary.activeIncomePaise)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Scheduled Expenses (Per Cycle)
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-orange-600 dark:text-orange-400">
              {formatINR(summary.activeExpensePaise)}
            </p>
          </CardContent>
        </Card>
      </div>

      {recurringRules.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm font-medium text-foreground">
              No recurring rules configured
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Add a scheduled rule for monthly salary, rent, or subscriptions.
            </p>
            <Button
              type="button"
              size="sm"
              className="mt-4 gap-1.5"
              onClick={openAddDialog}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Recurring Rule
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {recurringRules.map((rule) => {
            const Icon = getCategoryIcon(rule.category.icon);
            const isIncome = rule.type === "income";

            return (
              <Card
                key={rule.id}
                className={cn(!rule.isActive && "opacity-75")}
              >
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: `${rule.category.color}18`,
                        borderColor: `${rule.category.color}35`,
                        color: rule.category.color,
                      }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-semibold text-foreground">
                          {rule.description}
                        </p>
                        <Badge
                          variant="outline"
                          className={cn(
                            "h-5 px-1.5 text-[10px] font-semibold",
                            rule.isActive
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "border-muted-foreground/30 bg-muted text-muted-foreground",
                          )}
                        >
                          {rule.isActive ? "Active" : "Paused"}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span>{rule.category.name}</span>
                        <span>·</span>
                        <span>
                          {formatCadence(rule.frequency, rule.intervalCount)}
                        </span>
                        <span>·</span>
                        <span>
                          Next due:{" "}
                          <strong className="font-medium text-foreground">
                            {formatDisplayDate(rule.nextRunDate)}
                          </strong>
                        </span>
                        {rule.lastRunDate && (
                          <>
                            <span>·</span>
                            <span>
                              Last generated:{" "}
                              {formatDisplayDate(rule.lastRunDate)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    <span
                      className={cn(
                        "text-base font-bold tabular-nums",
                        isIncome
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-orange-700 dark:text-orange-400",
                      )}
                    >
                      {isIncome ? "+" : "-"}
                      {formatINR(rule.amountPaise)}
                    </span>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5 px-2.5 text-xs"
                        onClick={() => toggleRecurringRule(rule.id)}
                      >
                        {rule.isActive ? (
                          <>
                            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                            Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            Resume
                          </>
                        )}
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        aria-label={`Edit ${rule.description}`}
                        onClick={() => openEditDialog(rule)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Delete ${rule.description}`}
                        onClick={() => setDeletingRule(rule)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Recurring Rule Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingRule ? "Edit Recurring Rule" : "New Recurring Rule"}
            </DialogTitle>
            <DialogDescription>
              Define a recurring schedule in INR. Changes apply in-memory for
              this session.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="rec-type">Type</Label>
                <Select
                  value={formState.type}
                  onValueChange={(value) =>
                    handleTypeChange(value as TransactionType)
                  }
                >
                  <SelectTrigger id="rec-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expense">Expense</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rec-category">Category</Label>
                <Select
                  value={formState.categoryId}
                  onValueChange={(value) =>
                    setFormState((prev) => ({ ...prev, categoryId: value }))
                  }
                >
                  <SelectTrigger id="rec-category">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoriesForType.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rec-desc">Description</Label>
              <Input
                id="rec-desc"
                required
                maxLength={200}
                placeholder="e.g. Monthly Rent or SIP Investment"
                value={formState.description}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="rec-amount">Amount (₹ INR)</Label>
                <Input
                  id="rec-amount"
                  type="text"
                  inputMode="decimal"
                  required
                  placeholder="e.g. 15000.00"
                  value={formState.amountRupees}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      amountRupees: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rec-frequency">Frequency</Label>
                <Select
                  value={formState.frequency}
                  onValueChange={(value) =>
                    setFormState((prev) => ({
                      ...prev,
                      frequency: value as RecurrenceFrequency,
                    }))
                  }
                >
                  <SelectTrigger id="rec-frequency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="biweekly">Biweekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rec-interval">Every N Cycles</Label>
                <Input
                  id="rec-interval"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={formState.intervalCount}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      intervalCount: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="rec-start">Start Date</Label>
                <Input
                  id="rec-start"
                  type="date"
                  required
                  value={formState.startDate}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      startDate: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rec-next">Next Due Date</Label>
                <Input
                  id="rec-next"
                  type="date"
                  required
                  value={formState.nextRunDate}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      nextRunDate: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rec-end">End Date (Opt.)</Label>
                <Input
                  id="rec-end"
                  type="date"
                  value={formState.endDate}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      endDate: e.target.value,
                    }))
                  }
                />
              </div>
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
                {editingRule ? "Save Rule" : "Create Rule"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Rule Confirmation */}
      <Dialog
        open={Boolean(deletingRule)}
        onOpenChange={(open) => {
          if (!open) setDeletingRule(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Recurring Rule</DialogTitle>
            <DialogDescription>
              Remove the recurring rule{" "}
              <span className="font-medium text-foreground">
                {deletingRule?.description}
              </span>
              ? Already recorded historical transactions will remain in your
              ledger.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingRule(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (!deletingRule) return;
                deleteRecurringRule(deletingRule.id);
                setDeletingRule(null);
              }}
            >
              Delete Rule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
