import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/dal";
import { getDashboardData } from "@/lib/data/finance-repository";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardClientView } from "@/components/dashboard/dashboard-client-view";

export const metadata: Metadata = {
  title: "Dashboard",
};

function formatDisplayName(email: string | null): string {
  if (!email) return "there";
  const local = email.split("@")[0]?.trim();
  if (!local) return "there";
  return local.charAt(0).toUpperCase() + local.slice(1);
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-7 w-36 rounded-full" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <Skeleton className="h-96 rounded-xl lg:col-span-4" />
        <Skeleton className="h-96 rounded-xl lg:col-span-3" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  );
}

async function DashboardContent() {
  const user = await requireUser();
  const initialData = await getDashboardData(user.id);

  return (
    <DashboardClientView
      displayName={formatDisplayName(user.email)}
      initialData={initialData}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
