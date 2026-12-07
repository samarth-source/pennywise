import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/format/currency";
import type { BudgetStatus, BudgetWithProgress } from "@/lib/types/finance";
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
import { Progress } from "@/components/ui/progress";

interface BudgetOverviewCardProps {
  budgets: BudgetWithProgress[];
  periodLabel: string;
}

const STATUS_BADGE_MAP: Record<
  BudgetStatus,
  { label: string; className: string; barClassName: string }
> = {
  on_track: {
    label: "On Track",
    className:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    barClassName: "bg-emerald-500",
  },
  warning: {
    label: "Near Limit",
    className:
      "border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300",
    barClassName: "bg-amber-500",
  },
  exceeded: {
    label: "Exceeded",
    className:
      "border-red-500/35 bg-red-500/12 text-red-700 dark:text-red-300",
    barClassName: "bg-red-600 dark:bg-red-500",
  },
};

export function BudgetOverviewCard({
  budgets,
  periodLabel,
}: BudgetOverviewCardProps) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle className="text-base font-semibold">
            Monthly Budget Overview
          </CardTitle>
          <CardDescription>
            Category spending limits for {periodLabel}
          </CardDescription>
        </div>

        <Button asChild variant="ghost" size="sm" className="shrink-0 gap-1">
          <Link href="/budgets">
            <span>Manage budgets</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="flex-1 pt-0">
        {budgets.length === 0 ? (
          <div className="flex h-48 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            No budgets configured for {periodLabel}.
          </div>
        ) : (
          <ul className="space-y-4">
            {budgets.map((budget) => {
              const Icon = getCategoryIcon(budget.category.icon);
              const style = STATUS_BADGE_MAP[budget.status];
              const isOver = budget.remainingPaise < 0;

              return (
                <li key={budget.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border"
                        style={{
                          backgroundColor: `${budget.category.color}18`,
                          borderColor: `${budget.category.color}35`,
                          color: budget.category.color,
                        }}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="truncate text-sm font-medium text-foreground">
                        {budget.category.name}
                      </span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "h-5 px-1.5 text-[10px] font-semibold",
                          style.className,
                        )}
                      >
                        {style.label}
                      </Badge>
                    </div>

                    <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {formatINR(budget.spentPaise, { showDecimals: false })}
                      </span>{" "}
                      / {formatINR(budget.limitPaise, { showDecimals: false })}
                    </span>
                  </div>

                  <Progress
                    value={Math.min(100, budget.percentUsed)}
                    indicatorClassName={style.barClassName}
                    aria-label={`${budget.category.name} budget usage ${budget.percentUsed.toFixed(0)}%`}
                  />

                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={cn(
                        "tabular-nums",
                        isOver
                          ? "font-medium text-red-700 dark:text-red-400"
                          : "text-muted-foreground",
                      )}
                    >
                      {isOver
                        ? `Over by ${formatINR(Math.abs(budget.remainingPaise), { showDecimals: false })}`
                        : `${formatINR(budget.remainingPaise, { showDecimals: false })} remaining`}
                    </span>
                    <span className="font-medium tabular-nums text-muted-foreground">
                      {budget.percentUsed.toFixed(1)}%
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
