"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/format/currency";
import type { CategoryLinkCounts } from "@/lib/data/supabase-finance-repository";
import type { CategoryWithStats, TransactionType } from "@/lib/types/finance";
import {
  createCategoryAction,
  deleteCategoryAction,
  reassignAndDeleteCategoryAction,
  updateCategoryAction,
} from "@/features/categories/actions";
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

type ConflictResolution = "keep_target" | "sum_limits";

interface CategoriesViewProps {
  categories: CategoryWithStats[];
  linkCountsByCategoryId: Record<string, CategoryLinkCounts>;
}

export function CategoriesView({
  categories,
  linkCountsByCategoryId,
}: CategoriesViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [formOpen, setFormOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryWithStats | null>(null);
  const [deletingCat, setDeletingCat] = useState<CategoryWithStats | null>(
    null,
  );
  const [reassignTargetId, setReassignTargetId] = useState("");
  const [conflictMonths, setConflictMonths] = useState<string[] | null>(null);
  const [conflictStrategy, setConflictStrategy] =
    useState<ConflictResolution>("keep_target");
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState<TransactionType>("expense");
  const [color, setColor] = useState("#d97706");
  const [icon, setIcon] = useState("wallet");
  const [formError, setFormError] = useState<string | null>(null);

  const incomeCategories = useMemo(
    () => categories.filter((c) => c.type === "income"),
    [categories],
  );
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === "expense"),
    [categories],
  );

  const deletingLinkCounts = useMemo(() => {
    if (!deletingCat) {
      return { transactions: 0, budgets: 0, recurring: 0, total: 0 };
    }
    const counts = linkCountsByCategoryId[deletingCat.id] ?? {
      transactions: 0,
      budgets: 0,
      recurring: 0,
    };
    return {
      ...counts,
      total: counts.transactions + counts.budgets + counts.recurring,
    };
  }, [deletingCat, linkCountsByCategoryId]);

  const reassignmentCandidates = useMemo(() => {
    if (!deletingCat) return [];
    return categories.filter(
      (c) => c.id !== deletingCat.id && c.type === deletingCat.type,
    );
  }, [deletingCat, categories]);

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
    setConflictMonths(null);
    setConflictStrategy("keep_target");
    const candidates = categories.filter(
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

    startTransition(async () => {
      const result = editingCat
        ? await updateCategoryAction({
            id: editingCat.id,
            name: trimmed,
            type,
            color,
            icon,
          })
        : await createCategoryAction({
            name: trimmed,
            type,
            color,
            icon,
          });

      if (!result.ok) {
        setFormError(result.error ?? "Unable to save category.");
        return;
      }

      setFormOpen(false);
      router.refresh();
    });
  };

  const handleConfirmDelete = () => {
    if (!deletingCat) return;
    setDeleteError(null);

    startTransition(async () => {
      if (deletingLinkCounts.total === 0) {
        const res = await deleteCategoryAction(deletingCat.id);
        if (!res.ok) {
          setDeleteError(res.error ?? "Unable to delete category.");
          return;
        }
        setDeletingCat(null);
        router.refresh();
        return;
      }

      if (!reassignTargetId) {
        setDeleteError(
          "Create another category of the same type before reassigning and deleting.",
        );
        return;
      }

      const strategy = conflictMonths ? conflictStrategy : "reject";
      const res = await reassignAndDeleteCategoryAction({
        sourceId: deletingCat.id,
        targetId: reassignTargetId,
        budgetConflict: strategy,
      });

      if (!res.ok) {
        if (res.code === "BUDGET_CONFLICT") {
          setConflictMonths(res.conflictMonths ?? []);
          setDeleteError(null);
          return;
        }
        setDeleteError(res.error ?? "Unable to reassign and delete category.");
        return;
      }

      setDeletingCat(null);
      setConflictMonths(null);
      router.refresh();
    });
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
                  disabled={isPending}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-type">Type</Label>
                <Select
                  value={type}
                  onValueChange={(val) => setType(val as TransactionType)}
                  disabled={Boolean(editingCat) || isPending}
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
              <Select
                value={icon}
                onValueChange={setIcon}
                disabled={isPending}
              >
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
                      disabled={isPending}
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
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending
                  ? "Saving..."
                  : editingCat
                    ? "Save Category"
                    : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Safe Delete / Reassign Category Dialog */}
      <Dialog
        open={Boolean(deletingCat)}
        onOpenChange={(open) => {
          if (!open && !isPending) {
            setDeletingCat(null);
            setConflictMonths(null);
          }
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
                    onValueChange={(value) => {
                      setReassignTargetId(value);
                      setConflictMonths(null);
                    }}
                    disabled={isPending}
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

              {conflictMonths !== null && (
                <div className="space-y-3 rounded-lg border border-red-500/35 bg-red-500/10 p-3 text-xs">
                  <div className="flex items-start gap-2 text-red-900 dark:text-red-200">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold">
                        Monthly budget conflict detected
                      </p>
                      <p className="mt-0.5">
                        Both categories already have budgets in:{" "}
                        <strong>
                          {conflictMonths.length > 0
                            ? conflictMonths.join(", ")
                            : "the same month(s)"}
                        </strong>
                        . Choose how to resolve this conflict:
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="budget-conflict-strategy">
                      Budget Conflict Resolution
                    </Label>
                    <Select
                      value={conflictStrategy}
                      onValueChange={(val) =>
                        setConflictStrategy(val as ConflictResolution)
                      }
                      disabled={isPending}
                    >
                      <SelectTrigger id="budget-conflict-strategy">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="keep_target">
                          Keep target category&apos;s existing budget limits
                        </SelectItem>
                        <SelectItem value="sum_limits">
                          Combine (sum) both category budget limits
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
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
              onClick={() => {
                setDeletingCat(null);
                setConflictMonths(null);
              }}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={
                isPending ||
                (deletingLinkCounts.total > 0 &&
                  reassignmentCandidates.length === 0)
              }
            >
              {isPending
                ? "Processing..."
                : conflictMonths !== null
                  ? "Confirm Resolution & Delete"
                  : deletingLinkCounts.total > 0
                    ? "Reassign & Delete"
                    : "Delete Category"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
