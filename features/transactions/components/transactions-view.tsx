"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  Repeat,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { deriveTransactions } from "@/lib/data/finance-selectors";
import {
  formatINR,
  formatPaiseDecimal,
  parseRupeesToPaise,
  subtractPaise,
  sumPaise,
} from "@/lib/format/currency";
import {
  formatDisplayDate,
  formatMonthLabel,
  getMonthKeyFromDate,
} from "@/lib/format/dates";
import type {
  Category,
  TransactionSortOption,
  TransactionType,
  TransactionWithCategory,
} from "@/lib/types/finance";
import {
  createTransactionAction,
  deleteTransactionAction,
  updateTransactionAction,
} from "@/features/transactions/actions";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

interface FormState {
  description: string;
  type: TransactionType;
  categoryId: string;
  amountRupees: string;
  occurredOn: string;
  notes: string;
}

interface TransactionsViewProps {
  transactions: TransactionWithCategory[];
  categories: Category[];
  activeMonthKey: string;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function TransactionsView({
  transactions,
  categories,
  activeMonthKey,
}: TransactionsViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TransactionType | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [monthFilter, setMonthFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<TransactionSortOption>("date_desc");

  const [formOpen, setFormOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionWithCategory | null>(
    null,
  );
  const [deletingTx, setDeletingTx] = useState<TransactionWithCategory | null>(
    null,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [formState, setFormState] = useState<FormState>({
    description: "",
    type: "expense",
    categoryId: "",
    amountRupees: "",
    occurredOn: `${activeMonthKey}-01`,
    notes: "",
  });

  const availableMonths = useMemo(() => {
    const keys = new Set(
      transactions.map((tx) => getMonthKeyFromDate(tx.occurredOn)),
    );
    return Array.from(keys).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const filteredTransactions = useMemo(
    () =>
      deriveTransactions(transactions, categories, {
        query,
        type: typeFilter,
        categoryId: categoryFilter,
        monthKey: monthFilter,
        sortBy,
      }),
    [transactions, categories, query, typeFilter, categoryFilter, monthFilter, sortBy],
  );

  const summary = useMemo(() => {
    const incomePaise = sumPaise(
      filteredTransactions
        .filter((tx) => tx.type === "income")
        .map((tx) => tx.amountPaise),
    );
    const expensesPaise = sumPaise(
      filteredTransactions
        .filter((tx) => tx.type === "expense")
        .map((tx) => tx.amountPaise),
    );
    return {
      count: filteredTransactions.length,
      incomePaise,
      expensesPaise,
      netPaise: subtractPaise(incomePaise, expensesPaise),
    };
  }, [filteredTransactions]);

  const hasActiveFilters =
    query.trim() !== "" ||
    typeFilter !== "all" ||
    categoryFilter !== "all" ||
    monthFilter !== "all" ||
    sortBy !== "date_desc";

  const clearFilters = () => {
    setQuery("");
    setTypeFilter("all");
    setCategoryFilter("all");
    setMonthFilter("all");
    setSortBy("date_desc");
  };

  const categoriesForFormType = useMemo(
    () =>
      categories.filter(
        (cat) => !cat.isArchived && cat.type === formState.type,
      ),
    [categories, formState.type],
  );

  const openAddDialog = () => {
    const defaultType: TransactionType = "expense";
    const defaultCategory = categories.find(
      (c) => !c.isArchived && c.type === defaultType,
    );
    setEditingTx(null);
    setFormError(null);
    setFormState({
      description: "",
      type: defaultType,
      categoryId: defaultCategory?.id ?? "",
      amountRupees: "",
      occurredOn: getTodayIsoDate(),
      notes: "",
    });
    setFormOpen(true);
  };

  const openEditDialog = (tx: TransactionWithCategory) => {
    setEditingTx(tx);
    setFormError(null);
    setFormState({
      description: tx.description,
      type: tx.type,
      categoryId: tx.categoryId,
      amountRupees: formatPaiseDecimal(tx.amountPaise),
      occurredOn: tx.occurredOn,
      notes: tx.notes ?? "",
    });
    setFormOpen(true);
  };

  const handleTypeChange = (nextType: TransactionType) => {
    const firstMatch = categories.find(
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

    const trimmedDesc = formState.description.trim();
    if (trimmedDesc.length < 1 || trimmedDesc.length > 200) {
      setFormError("Description must be between 1 and 200 characters.");
      return;
    }

    if (!formState.categoryId) {
      setFormError("Please select a category.");
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(formState.occurredOn)) {
      setFormError("Please enter a valid date (YYYY-MM-DD).");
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

    const payload = {
      description: trimmedDesc,
      type: formState.type,
      categoryId: formState.categoryId,
      amountPaise,
      occurredOn: formState.occurredOn,
      notes: formState.notes.trim() || null,
    };

    startTransition(async () => {
      const result = editingTx
        ? await updateTransactionAction({ ...payload, id: editingTx.id })
        : await createTransactionAction(payload);

      if (!result.ok) {
        setFormError(result.error ?? "Unable to save transaction.");
        return;
      }

      setFormOpen(false);
      router.refresh();
    });
  };

  const handleConfirmDelete = () => {
    if (!deletingTx) return;
    setDeleteError(null);

    startTransition(async () => {
      const result = await deleteTransactionAction(deletingTx.id);
      if (!result.ok) {
        setDeleteError(result.error ?? "Unable to delete transaction.");
        return;
      }
      setDeletingTx(null);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Transactions
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Search, filter, and manage your income and expense entries in INR.
          </p>
        </div>

        <Button
          type="button"
          onClick={openAddDialog}
          className="gap-2 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Transaction
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Matching Entries
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
              {summary.count}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Filtered Income
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatINR(summary.incomePaise)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Filtered Expenses
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-orange-600 dark:text-orange-400">
              {formatINR(summary.expensesPaise)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Filtered Net
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
              {formatINR(summary.netPaise, { showSign: true })}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search description, category, or notes..."
                aria-label="Search transactions"
                className="pl-9"
              />
            </div>

            <Select
              value={typeFilter}
              onValueChange={(value) =>
                setTypeFilter(value as TransactionType | "all")
              }
            >
              <SelectTrigger aria-label="Filter by type">
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
              </SelectContent>
            </Select>

            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger aria-label="Filter by category">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={monthFilter} onValueChange={setMonthFilter}>
              <SelectTrigger aria-label="Filter by month">
                <SelectValue placeholder="All months" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All months</SelectItem>
                {availableMonths.map((m) => (
                  <SelectItem key={m} value={m}>
                    {formatMonthLabel(m)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={sortBy}
              onValueChange={(value) =>
                setSortBy(value as TransactionSortOption)
              }
            >
              <SelectTrigger aria-label="Sort transactions">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date_desc">Date: Newest first</SelectItem>
                <SelectItem value="date_asc">Date: Oldest first</SelectItem>
                <SelectItem value="amount_desc">Amount: High to low</SelectItem>
                <SelectItem value="amount_asc">Amount: Low to high</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasActiveFilters && (
            <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
              <span>
                Showing {filteredTransactions.length} of {transactions.length}{" "}
                transactions
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-7 gap-1 px-2 text-xs"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear filters
              </Button>
            </div>
          )}

          {filteredTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12 text-center">
              <p className="text-sm font-medium text-foreground">
                {transactions.length === 0
                  ? "No transactions recorded yet"
                  : "No transactions match your current filters"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {transactions.length === 0
                  ? "Add your first income or expense entry to start tracking."
                  : "Try clearing filters or add a new income or expense entry."}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </Button>
                )}
                <Button type="button" size="sm" onClick={openAddDialog}>
                  Add Transaction
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Description</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTransactions.map((tx) => {
                      const Icon = getCategoryIcon(tx.category.icon);
                      const isIncome = tx.type === "income";
                      return (
                        <TableRow key={tx.id}>
                          <TableCell>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 font-medium text-foreground">
                                <span className="truncate">{tx.description}</span>
                                {tx.recurringRuleId && (
                                  <Badge
                                    variant="outline"
                                    className="h-5 gap-1 px-1.5 text-[10px] font-normal text-muted-foreground"
                                  >
                                    <Repeat
                                      className="h-2.5 w-2.5"
                                      aria-hidden="true"
                                    />
                                    Recurring
                                  </Badge>
                                )}
                              </div>
                              {tx.notes && (
                                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                  {tx.notes}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="inline-flex items-center gap-2">
                              <span
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border"
                                style={{
                                  backgroundColor: `${tx.category.color}18`,
                                  borderColor: `${tx.category.color}35`,
                                  color: tx.category.color,
                                }}
                              >
                                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                              <span className="text-sm text-foreground">
                                {tx.category.name}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                            {formatDisplayDate(tx.occurredOn)}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={cn(
                                "gap-1 capitalize",
                                isIncome
                                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                  : "border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300",
                              )}
                            >
                              {isIncome ? (
                                <ArrowDownLeft
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ArrowUpRight
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                              )}
                              {tx.type}
                            </Badge>
                          </TableCell>
                          <TableCell
                            className={cn(
                              "whitespace-nowrap text-right font-semibold tabular-nums",
                              isIncome
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-orange-700 dark:text-orange-400",
                            )}
                          >
                            {isIncome ? "+" : "-"}
                            {formatINR(tx.amountPaise)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                aria-label={`Edit ${tx.description}`}
                                onClick={() => openEditDialog(tx)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                aria-label={`Delete ${tx.description}`}
                                onClick={() => {
                                  setDeleteError(null);
                                  setDeletingTx(tx);
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile card list */}
              <ul className="divide-y md:hidden">
                {filteredTransactions.map((tx) => {
                  const Icon = getCategoryIcon(tx.category.icon);
                  const isIncome = tx.type === "income";
                  return (
                    <li
                      key={tx.id}
                      className="space-y-2.5 py-3.5 first:pt-1 last:pb-1"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                            style={{
                              backgroundColor: `${tx.category.color}18`,
                              borderColor: `${tx.category.color}35`,
                              color: tx.category.color,
                            }}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {tx.description}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {tx.category.name} ·{" "}
                              {formatDisplayDate(tx.occurredOn)}
                            </p>
                          </div>
                        </div>

                        <span
                          className={cn(
                            "shrink-0 text-sm font-semibold tabular-nums",
                            isIncome
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-orange-700 dark:text-orange-400",
                          )}
                        >
                          {isIncome ? "+" : "-"}
                          {formatINR(tx.amountPaise)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pl-11">
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className={cn(
                              "h-5 px-1.5 text-[10px] capitalize",
                              isIncome
                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : "border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300",
                            )}
                          >
                            {tx.type}
                          </Badge>
                          {tx.recurringRuleId && (
                            <Badge
                              variant="secondary"
                              className="h-5 px-1.5 text-[10px]"
                            >
                              Recurring
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => openEditDialog(tx)}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => {
                              setDeleteError(null);
                              setDeletingTx(tx);
                            }}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Transaction Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingTx ? "Edit Transaction" : "Add Transaction"}
            </DialogTitle>
            <DialogDescription>
              Enter amounts in INR (e.g. 1250 or 1250.50).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tx-type">Type</Label>
                <Select
                  value={formState.type}
                  onValueChange={(value) =>
                    handleTypeChange(value as TransactionType)
                  }
                  disabled={isPending}
                >
                  <SelectTrigger id="tx-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expense">Expense</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tx-date">Date</Label>
                <Input
                  id="tx-date"
                  type="date"
                  required
                  disabled={isPending}
                  value={formState.occurredOn}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      occurredOn: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tx-description">Description</Label>
              <Input
                id="tx-description"
                required
                maxLength={200}
                disabled={isPending}
                placeholder="e.g. BigBasket Weekly Groceries"
                value={formState.description}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tx-category">Category</Label>
                <Select
                  value={formState.categoryId}
                  onValueChange={(value) =>
                    setFormState((prev) => ({ ...prev, categoryId: value }))
                  }
                  disabled={isPending}
                >
                  <SelectTrigger id="tx-category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoriesForFormType.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tx-amount">Amount (₹ INR)</Label>
                <Input
                  id="tx-amount"
                  type="text"
                  inputMode="decimal"
                  required
                  disabled={isPending}
                  placeholder="e.g. 2450.00"
                  value={formState.amountRupees}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      amountRupees: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tx-notes">Notes (Optional)</Label>
              <Textarea
                id="tx-notes"
                rows={2}
                maxLength={500}
                disabled={isPending}
                placeholder="Optional memo or reference..."
                value={formState.notes}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, notes: e.target.value }))
                }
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
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending
                  ? "Saving..."
                  : editingTx
                    ? "Save Changes"
                    : "Add Transaction"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingTx)}
        onOpenChange={(open) => {
          if (!open && !isPending) {
            setDeletingTx(null);
            setDeleteError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Transaction</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently remove this transaction?
            </DialogDescription>
          </DialogHeader>

          {deletingTx && (
            <div className="rounded-lg border bg-muted/40 p-3 text-sm">
              <p className="font-medium text-foreground">
                {deletingTx.description}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {deletingTx.category.name} ·{" "}
                {formatDisplayDate(deletingTx.occurredOn)} ·{" "}
                <span className="font-semibold tabular-nums text-foreground">
                  {formatINR(deletingTx.amountPaise)}
                </span>
              </p>
            </div>
          )}

          {deleteError && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {deleteError}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingTx(null)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isPending}
            >
              {isPending ? "Deleting..." : "Delete Transaction"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
