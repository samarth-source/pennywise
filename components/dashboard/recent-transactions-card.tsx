import Link from "next/link";
import { ArrowDownLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/format/currency";
import { formatDisplayDate } from "@/lib/format/dates";
import type { TransactionWithCategory } from "@/lib/types/finance";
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

interface RecentTransactionsCardProps {
  transactions: TransactionWithCategory[];
}

export function RecentTransactionsCard({
  transactions,
}: RecentTransactionsCardProps) {
  const latestFive = transactions.slice(0, 5);

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle className="text-base font-semibold">
            Recent Transactions
          </CardTitle>
          <CardDescription>Latest 5 income and expense entries</CardDescription>
        </div>

        <Button asChild variant="ghost" size="sm" className="shrink-0 gap-1">
          <Link href="/transactions">
            <span>View all</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="flex-1 pt-0">
        {latestFive.length === 0 ? (
          <div className="flex h-48 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            No transactions recorded yet.
          </div>
        ) : (
          <ul className="divide-y">
            {latestFive.map((tx) => {
              const Icon = getCategoryIcon(tx.category.icon);
              const isIncome = tx.type === "income";

              return (
                <li
                  key={tx.id}
                  className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                      style={{
                        backgroundColor: `${tx.category.color}18`,
                        borderColor: `${tx.category.color}35`,
                        color: tx.category.color,
                      }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {tx.description}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <Badge
                          variant="secondary"
                          className="h-5 px-1.5 text-[11px] font-medium"
                        >
                          {tx.category.name}
                        </Badge>
                        <span>{formatDisplayDate(tx.occurredOn)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex h-5 w-5 items-center justify-center rounded-full",
                        isIncome
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : "bg-orange-500/15 text-orange-600 dark:text-orange-400",
                      )}
                      title={isIncome ? "Income" : "Expense"}
                    >
                      {isIncome ? (
                        <ArrowDownLeft className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span className="sr-only">
                        {isIncome ? "Income" : "Expense"}
                      </span>
                    </span>

                    <span
                      className={cn(
                        "text-sm font-semibold tabular-nums",
                        isIncome
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-orange-700 dark:text-orange-400",
                      )}
                    >
                      {isIncome ? "+" : "-"}
                      {formatINR(tx.amountPaise)}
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
