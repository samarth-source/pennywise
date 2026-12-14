import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/dal";
import { Skeleton } from "@/components/ui/skeleton";
import { TransactionsView } from "@/features/transactions/components/transactions-view";

export const metadata: Metadata = {
  title: "Transactions",
};

async function TransactionsContent() {
  await requireUser();
  return <TransactionsView />;
}

export default function TransactionsPage() {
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
          <Skeleton className="h-96 rounded-xl" />
        </div>
      }
    >
      <TransactionsContent />
    </Suspense>
  );
}
