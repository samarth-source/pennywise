import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/dal";
import { Skeleton } from "@/components/ui/skeleton";
import { ReportsView } from "@/features/reports/components/reports-view";

export const metadata: Metadata = {
  title: "Reports",
};

async function ReportsContent() {
  await requireUser();
  return <ReportsView />;
}

export default function ReportsPage() {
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
          <Skeleton className="h-80 rounded-xl" />
        </div>
      }
    >
      <ReportsContent />
    </Suspense>
  );
}
