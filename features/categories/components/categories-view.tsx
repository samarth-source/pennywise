"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/format/currency";
import type { CategoryWithStats, TransactionType } from "@/lib/types/finance";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const CATEGORY_COLORS = [
  { label: "Emerald", hex: "#059669" },
  { label: "Mint", hex: "#10b981" },
  { label: "Teal", hex: "#14b8a6" },
  { label: "Warm Orange", hex: "#ea580c" },
  { label: "Amber", hex: "#d97706" },
  { label: "Gold", hex: "#f59e0b" },
  { label: "Bronze", hex: "#b45309" },
  { label: "Olive", hex: "#65a30d" },
  { label: "Muted Red", hex: "#dc2626" },
  { label: "Warm Stone", hex: "#78716c" },
];

const CATEGORY_ICONS = [
  { value: "wallet", label: "Wallet" },
  { value: "briefcase", label: "Briefcase" },
  { value: "laptop", label: "Laptop" },
  { value: "trending-up", label: "Investments" },
  { value: "home", label: "Home" },
  { value: "shopping-cart", label: "Groceries" },
  { value: "utensils", label: "Dining" },
  { value: "zap", label: "Utilities" },
  { value: "car", label: "Transport" },
  { value: "heart-pulse", label: "Healthcare" },
  { value: "repeat", label: "Subscriptions" },
];

export function CategoriesView() {
  const {
    snapshot,
    categoriesWithStats,
    addCategory,
    updateCategory,
    deleteCategory,
    reassignAndDeleteCategory,
  } = useMockFinance();

  const [formOpen, setFormOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryWithStats | null>(null);
  const [deletingCat, setDeletingCat] = useState<CategoryWithStats | null>(
    null,
  );
  const [reassignTargetId, setReassignTargetId] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState<TransactionType>("expense");
  const [color, setColor] = useState("#d97706");
  const [icon, setIcon] = useState("wallet");
  const [formError, setFormError] = useState<string | null>(null);

  const incomeCategories = useMemo(
    () => categoriesWithStats.filter((c) => c.type === "income"),
    [categoriesWithStats],
  );
  const expenseCategories = useMemo(
    () => categoriesWithStats.filter((c) => c.type === "expense"),
    [categoriesWithStats],
  );

  const deletingLinkCounts = useMemo(() => {
    if (!deletingCat) {
      return { transactions: 0, budgets: 0, recurring: 0, total: 0 };
    }
    const transactions = snapshot.transactions.filter(
      (tx) => tx.categoryId === deletingCat.id,
    ).length;
    const budgets = snapshot.budgets.filter(
      (b) => b.categoryId === deletingCat.id,
    ).length;
    const recurring = snapshot.recurringRules.filter(
      (r) => r.categoryId === deletingCat.id,
    ).length;
    return {
      transactions,
      budgets,
      recurring,
      total: transactions + budgets + recurring,
    };
  }, [
    deletingCat,
    snapshot.transactions,
    snapshot.budgets,
    snapshot.recurringRules,
  ]);

  const reassignmentCandidates = useMemo(() => {
    if (!deletingCat) return [];
    return categoriesWithStats.filter(
      (c) => c.id !== deletingCat.id && c.type === deletingCat.type,
    );
  }, [deletingCat, categoriesWithStats]);

  const openAddDialog = (defaultType: TransactionType = "expense") => {
    setEditingCat(null);
    setName("");
    setType(defaultType);
    setColor(defaultType === "income" ? "#059669" : "#d97706");
    setIcon(defaultType === "income" ? "briefcase" : "wallet");
    setFormError(null);
    setFormOpen(true);
  };

  const openEditDialog = (cat: CategoryWithStats) => {
    setEditingCat(cat);
    setName(cat.name);
    setType(cat.type);
    setColor(cat.color);
    setIcon(cat.icon);
    setFormError(null);
    setFormOpen(true);
  };

  const openDeleteDialog = (cat: CategoryWithStats) => {
    setDeletingCat(cat);
    setDeleteError(null);
    const candidates = categoriesWithStats.filter(
      (c) => c.id !== cat.id && c.type === cat.type,
    );
    setReassignTargetId(candidates[0]?.id ?? "");
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 60) {
      setFormError("Category name must be between 1 and 60 characters.");
      return;
    }

    const payload = { name: trimmed, type, color, icon };
    const result = editingCat
      ? updateCategory(editingCat.id, payload)
      : addCategory(payload);

    if (!result.ok) {
      setFormError(result.error ?? "Unable to save category.");
      return;
    }
    setFormOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deletingCat) return;
    setDeleteError(null);

    if (deletingLinkCounts.total === 0) {
      const res = deleteCategory(deletingCat.id);
      if (!res.ok) {
        setDeleteError(res.error ?? "Unable to delete category.");
        return;
      }
      setDeletingCat(null);
      return;
    }

    if (!reassignTargetId) {
      setDeleteError(
        "Create another category of the same type before reassigning and deleting.",
      );
      return;
    }

    const res = reassignAndDeleteCategory(deletingCat.id, reassignTargetId);
    if (!res.ok) {
      setDeleteError(res.error ?? "Unable to reassign and delete category.");
      return;
    }
    setDeletingCat(null);
  };

  const renderSection = (
    title: string,
    subtitle: string,
    sectionType: TransactionType,
    items: CategoryWithStats[],
  ) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
          <CardDescription>{subtitle}</CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => openAddDialog(sectionType)}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add {sectionType === "income" ? "Income" : "Expense"}
        </Button>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
            No {sectionType} categories defined yet.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((cat) => {
              const Icon = getCategoryIcon(cat.icon);
              return (
                <div
                  key={cat.id}
                  className="flex items-start justify-between gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/30"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: `${cat.color}18`,
                        borderColor: `${cat.color}35`,
                        color: cat.color,
                      }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {cat.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {cat.transactionCount} transaction
                        {cat.transactionCount === 1 ? "" : "s"}
                      </p>
                      <p
                        className={cn(
                          "mt-1 text-xs font-semibold tabular-nums",
                          cat.type === "income"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-orange-700 dark:text-orange-400",
                        )}
                      >
                        {formatINR(cat.totalAmountPaise)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`Edit ${cat.name}`}
                      onClick={() => openEditDialog(cat)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Delete ${cat.name}`}
                      onClick={() => openDeleteDialog(cat)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Categories
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Organize income and expense categories with consistent colors, icons,
            and safe reassignment.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => openAddDialog("expense")}
          className="gap-2 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Category
        </Button>
      </div>

      <SessionNoticeBanner />

      {renderSection(
        "Income Categories",
        `${incomeCategories.length} categories tracking inflows`,
        "income",
        incomeCategories,
      )}

      {renderSection(
        "Expense Categories",
        `${expenseCategories.length} categories tracking outflows`,
        "expense",
        expenseCategories,
      )}

      {/* Add / Edit Category Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCat ? "Edit Category" : "New Category"}
            </DialogTitle>
            <DialogDescription>
              Customize category name, icon, and warm fintech color swatch.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cat-name">Category Name</Label>
                <Input
                  id="cat-name"
                  required
                  maxLength={60}
                  placeholder="e.g. Investments"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-type">Type</Label>
                <Select
                  value={type}
                  onValueChange={(val) => setType(val as TransactionType)}
                  disabled={Boolean(editingCat)}
                >
                  <SelectTrigger id="cat-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expense">Expense</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-icon">Icon</Label>
              <Select value={icon} onValueChange={setIcon}>
                <SelectTrigger id="cat-icon">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORY_ICONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Color Swatch</Label>
              <div className="flex flex-wrap gap-2">
                {CATEGORY_COLORS.map((swatch) => {
                  const selected = color === swatch.hex;
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => setColor(swatch.hex)}
                      title={swatch.label}
                      aria-label={`Select color ${swatch.label}`}
                      aria-pressed={selected}
                      className={cn(
                        "h-7 w-7 rounded-full border-2 transition-transform",
                        selected
                          ? "scale-110 border-foreground ring-2 ring-ring ring-offset-2"
                          : "border-transparent hover:scale-105",
                      )}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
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
                {editingCat ? "Save Category" : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Safe Delete / Reassign Category Dialog */}
      <Dialog
        open={Boolean(deletingCat)}
        onOpenChange={(open) => {
          if (!open) setDeletingCat(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Category</DialogTitle>
            <DialogDescription>
              {deletingLinkCounts.total === 0
                ? `Remove "${deletingCat?.name}"? No transactions, budgets, or recurring rules reference this category.`
                : `"${deletingCat?.name}" is still linked to existing financial records and cannot be removed without reassigning them first.`}
            </DialogDescription>
          </DialogHeader>

          {deletingCat && deletingLinkCounts.total > 0 && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-semibold">Linked records found:</p>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary">
                      {deletingLinkCounts.transactions} transaction(s)
                    </Badge>
                    <Badge variant="secondary">
                      {deletingLinkCounts.budgets} budget(s)
                    </Badge>
                    <Badge variant="secondary">
                      {deletingLinkCounts.recurring} recurring rule(s)
                    </Badge>
                  </div>
                </div>
              </div>

              {reassignmentCandidates.length > 0 ? (
                <div className="space-y-1.5">
                  <Label htmlFor="reassign-target">
                    Reassign all linked records to:
                  </Label>
                  <Select
                    value={reassignTargetId}
                    onValueChange={setReassignTargetId}
                  >
                    <SelectTrigger id="reassign-target">
                      <SelectValue placeholder="Choose replacement category" />
                    </SelectTrigger>
                    <SelectContent>
                      {reassignmentCandidates.map((cand) => (
                        <SelectItem key={cand.id} value={cand.id}>
                          {cand.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <p className="text-xs text-destructive">
                  No other {deletingCat.type} categories exist to reassign
                  these items to. Create a replacement category first.
                </p>
              )}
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
              onClick={() => setDeletingCat(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={
                deletingLinkCounts.total > 0 &&
                reassignmentCandidates.length === 0
              }
            >
              {deletingLinkCounts.total > 0
                ? "Reassign & Delete"
                : "Delete Category"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
