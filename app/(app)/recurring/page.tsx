import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/dal";
import { Skeleton } from "@/components/ui/skeleton";
import { RecurringView } from "@/features/recurring/components/recurring-view";

export const metadata: Metadata = {
  title: "Recurring",
};

async function RecurringContent() {
  await requireUser();
  return <RecurringView />;
}

export default function RecurringPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-12 w-64" />
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
          <Skeleton className="h-64 rounded-xl" />
        </div>
      }
    >
      <RecurringContent />
    </Suspense>
  );
}
