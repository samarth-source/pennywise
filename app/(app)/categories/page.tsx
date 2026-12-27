import type { Metadata } from "next";
import { Suspense } from "react";
import { getLiveCategoriesPageData } from "@/lib/data/supabase-finance-repository";
import { Skeleton } from "@/components/ui/skeleton";
import { CategoriesView } from "@/features/categories/components/categories-view";

export const metadata: Metadata = {
  title: "Categories",
};

async function CategoriesContent() {
  const { categories, linkCountsByCategoryId } =
    await getLiveCategoriesPageData();

  return (
    <CategoriesView
      categories={categories}
      linkCountsByCategoryId={linkCountsByCategoryId}
    />
  );
}

export default function CategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      }
    >
      <CategoriesContent />
    </Suspense>
  );
}
