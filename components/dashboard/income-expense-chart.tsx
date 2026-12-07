"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactINR, formatINR } from "@/lib/format/currency";
import { formatMonthLabel } from "@/lib/format/dates";
import type { MonthlyCashflowPoint } from "@/lib/types/finance";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface IncomeExpenseChartProps {
  data: MonthlyCashflowPoint[];
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: MonthlyCashflowPoint;
  }>;
}

function CashflowTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const point = payload[0].payload;

  return (
    <div className="rounded-lg border bg-popover px-3.5 py-2.5 text-xs text-popover-foreground shadow-lg">
      <p className="mb-2 font-semibold text-foreground">
        {formatMonthLabel(point.monthKey, true)}
      </p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Income
          </span>
          <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatINR(point.incomePaise)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-orange-600" />
            Expenses
          </span>
          <span className="font-semibold tabular-nums text-orange-600 dark:text-orange-400">
            {formatINR(point.expensesPaise)}
          </span>
        </div>
        <div className="border-t pt-1 flex items-center justify-between gap-6">
          <span className="text-muted-foreground">Net Savings</span>
          <span className="font-semibold tabular-nums text-foreground">
            {formatINR(point.savingsPaise, { showSign: true })}
          </span>
        </div>
      </div>
    </div>
  );
}

export function IncomeExpenseChart({ data }: IncomeExpenseChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold">
            Income vs. Expenses
          </CardTitle>
          <CardDescription>
            Monthly cashflow across the last {data.length} months
          </CardDescription>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            Income
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-orange-600" />
            Expenses
          </span>
        </div>
      </CardHeader>

      <CardContent className="flex-1 pt-2">
        {!mounted ? (
          <Skeleton className="h-[290px] w-full rounded-lg" />
        ) : data.length === 0 ? (
          <div className="flex h-[290px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            No cashflow data available for this period.
          </div>
        ) : (
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 8, right: 8, left: -4, bottom: 0 }}
                barGap={6}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="hsl(var(--border))"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                />
                <YAxis
                  width={64}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  tickFormatter={(value) => formatCompactINR(Number(value))}
                />
                <Tooltip
                  cursor={{ fill: "hsl(var(--muted) / 0.45)" }}
                  content={<CashflowTooltip />}
                />
                <Bar
                  dataKey="incomePaise"
                  name="Income"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="expensesPaise"
                  name="Expenses"
                  fill="#ea580c"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
