import { Suspense } from "react";
import { requireUser } from "@/lib/auth/dal";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface PendingRouteCardProps {
  title: string;
  description: string;
  milestoneLabel: string;
  plannedHighlights: string[];
}

async function VerifiedSessionBadge() {
  const user = await requireUser();
  return (
    <p className="text-xs text-muted-foreground">
      Authenticated session verified for{" "}
      <span className="font-medium text-foreground">
        {user.email ?? user.id}
      </span>
      .
    </p>
  );
}

export function PendingRouteCard({
  title,
  description,
  milestoneLabel,
  plannedHighlights,
}: PendingRouteCardProps) {
  return (
    <div className="space-y-6">
      <Card className="border-dashed">
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-xl">{title}</CardTitle>
            <Badge
              variant="outline"
              className="border-primary/30 bg-accent/70 text-accent-foreground"
            >
              {milestoneLabel}
            </Badge>
          </div>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg bg-muted/50 p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Pending implementation scope
            </p>
            <ul className="list-disc space-y-1 pl-4 text-sm text-muted-foreground">
              {plannedHighlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <Suspense fallback={<Skeleton className="h-4 w-64" />}>
            <VerifiedSessionBadge />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
