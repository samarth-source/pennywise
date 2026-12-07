import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

export type StatCardTone = "primary" | "income" | "expense" | "savings";

interface StatCardProps {
  title: string;
  formattedValue: string;
  icon: LucideIcon;
  tone: StatCardTone;
  deltaPercent?: number | null;
  deltaLabel?: string;
  invertDeltaColors?: boolean;
  footnote?: string;
}

const TONE_ICON_STYLES: Record<StatCardTone, string> = {
  primary:
    "bg-amber-500/15 text-amber-700 ring-1 ring-amber-500/25 dark:bg-amber-500/20 dark:text-amber-300",
  income:
    "bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/25 dark:bg-emerald-500/20 dark:text-emerald-300",
  expense:
    "bg-orange-500/15 text-orange-700 ring-1 ring-orange-500/25 dark:bg-orange-500/20 dark:text-orange-300",
  savings:
    "bg-amber-500/15 text-amber-700 ring-1 ring-amber-500/25 dark:bg-amber-500/20 dark:text-amber-300",
};

export function StatCard({
  title,
  formattedValue,
  icon: Icon,
  tone,
  deltaPercent,
  deltaLabel = "vs last month",
  invertDeltaColors = false,
  footnote,
}: StatCardProps) {
  const hasDelta = deltaPercent !== undefined && deltaPercent !== null;
  const isPositive = hasDelta && deltaPercent > 0;
  const isNegative = hasDelta && deltaPercent < 0;

  const isFavorable = invertDeltaColors ? isNegative : isPositive;
  const isUnfavorable = invertDeltaColors ? isPositive : isNegative;

  const deltaColorClass = isFavorable
    ? "text-emerald-700 bg-emerald-500/12 dark:text-emerald-300 dark:bg-emerald-500/15"
    : isUnfavorable
      ? "text-orange-700 bg-orange-500/12 dark:text-orange-300 dark:bg-orange-500/15"
      : "text-muted-foreground bg-muted";

  const formattedDelta = hasDelta
    ? `${deltaPercent > 0 ? "+" : ""}${deltaPercent.toFixed(1)}%`
    : null;

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {title}
            </p>
            <p className="truncate text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {formattedValue}
            </p>
          </div>
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              TONE_ICON_STYLES[tone],
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          {hasDelta && formattedDelta ? (
            <>
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold tabular-nums",
                  deltaColorClass,
                )}
              >
                {isPositive ? (
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                ) : isNegative ? (
                  <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {formattedDelta}
              </span>
              <span className="text-muted-foreground">{deltaLabel}</span>
            </>
          ) : null}

          {footnote ? (
            <span className="text-muted-foreground">{footnote}</span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
