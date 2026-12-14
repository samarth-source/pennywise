import { Suspense } from "react";
import { requireUser } from "@/lib/auth/dal";
import { AppShell } from "@/components/layout/app-shell";
import { UserMenu } from "@/components/layout/user-menu";
import { MockFinanceProvider } from "@/components/providers/mock-finance-provider";
import { Skeleton } from "@/components/ui/skeleton";

async function AuthenticatedUserSlot() {
  const user = await requireUser();
  return <UserMenu email={user.email} />;
}

export default function AppGroupLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <MockFinanceProvider>
      <AppShell
        userSlot={
          <Suspense fallback={<Skeleton className="h-9 w-28 rounded-md" />}>
            <AuthenticatedUserSlot />
          </Suspense>
        }
      >
        {children}
      </AppShell>
    </MockFinanceProvider>
  );
}
