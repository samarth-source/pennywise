import type { Metadata } from "next";
import { Suspense } from "react";
import { getLiveBudgetsPageData } from "@/lib/data/supabase-finance-repository";
import { Skeleton } from "@/components/ui/skeleton";
import { BudgetsView } from "@/features/budgets/components/budgets-view";

export const metadata: Metadata = {
  title: "Budgets",
};

async function BudgetsContent() {
  const { activeMonthKey, availableMonths, budgetsByMonth, expenseCategories } =
    await getLiveBudgetsPageData();

  return (
    <BudgetsView
      activeMonthKey={activeMonthKey}
      availableMonths={availableMonths}
      budgetsByMonth={budgetsByMonth}
      expenseCategories={expenseCategories}
    />
  );
}

export default function BudgetsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-12 w-64" />
          <div className="grid gap-4 sm:grid-cols-4">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
          </div>
        </div>
      }
    >
      <BudgetsContent />
    </Suspense>
  );
}
