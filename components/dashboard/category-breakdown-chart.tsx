"use client";

import { useEffect, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatCompactINR, formatINR } from "@/lib/format/currency";
import type { CategoryBreakdownItem } from "@/lib/types/finance";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface CategoryBreakdownChartProps {
  data: CategoryBreakdownItem[];
  totalExpensesPaise: number;
  periodLabel: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: CategoryBreakdownItem;
  }>;
}

function BreakdownTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const item = payload[0].payload;

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg">
      <div className="flex items-center gap-2 font-semibold text-foreground">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: item.color }}
        />
        <span>{item.name}</span>
      </div>
      <div className="mt-1 flex items-center justify-between gap-4 tabular-nums">
        <span className="font-semibold">{formatINR(item.amountPaise)}</span>
        <span className="text-muted-foreground">
          {item.percentage.toFixed(1)}%
        </span>
      </div>
    </div>
  );
}

export function CategoryBreakdownChart({
  data,
  totalExpensesPaise,
  periodLabel,
}: CategoryBreakdownChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Expense Breakdown
        </CardTitle>
        <CardDescription>Spending by category for {periodLabel}</CardDescription>
      </CardHeader>

      <CardContent className="flex-1 pt-1">
        {!mounted ? (
          <Skeleton className="h-[290px] w-full rounded-lg" />
        ) : data.length === 0 ? (
          <div className="flex h-[290px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            No expenses recorded for {periodLabel}.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-[200px_1fr] sm:items-center">
            <div className="relative mx-auto h-[210px] w-[210px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="amountPaise"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={90}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {data.map((entry) => (
                      <Cell key={entry.categoryId} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<BreakdownTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Total Spent
                </span>
                <span className="text-base font-bold tabular-nums text-foreground">
                  {formatCompactINR(totalExpensesPaise)}
                </span>
              </div>
            </div>

            <ul
              className="space-y-2.5"
              aria-label="Expense breakdown legend"
            >
              {data.map((item) => (
                <li
                  key={item.categoryId}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-foreground">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5 tabular-nums">
                    <span className="font-medium text-foreground">
                      {formatINR(item.amountPaise, { showDecimals: false })}
                    </span>
                    <span className="w-11 text-right text-xs text-muted-foreground">
                      {item.percentage.toFixed(1)}%
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
