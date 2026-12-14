"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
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

interface SavingsTrendChartProps {
  data: MonthlyCashflowPoint[];
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: MonthlyCashflowPoint;
  }>;
}

function SavingsTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const point = payload[0].payload;

  return (
    <div className="rounded-lg border bg-popover px-3.5 py-2.5 text-xs text-popover-foreground shadow-lg">
      <p className="mb-1 font-semibold text-foreground">
        {formatMonthLabel(point.monthKey, true)}
      </p>
      <p className="font-semibold tabular-nums text-amber-600 dark:text-amber-400">
        Net Savings: {formatINR(point.savingsPaise, { showSign: true })}
      </p>
    </div>
  );
}

export function SavingsTrendChart({ data }: SavingsTrendChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Monthly Savings Trend
        </CardTitle>
        <CardDescription>
          Net monthly surplus over the {data.length}-month window
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 pt-2">
        {!mounted ? (
          <Skeleton className="h-[260px] w-full rounded-lg" />
        ) : data.length === 0 ? (
          <div className="flex h-[260px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            No savings history available.
          </div>
        ) : (
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 8, right: 8, left: -4, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="savingsAreaGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#d97706" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#d97706" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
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
                <Tooltip content={<SavingsTooltip />} />
                <Area
                  type="monotone"
                  dataKey="savingsPaise"
                  name="Net Savings"
                  stroke="#d97706"
                  strokeWidth={2.5}
                  fill="url(#savingsAreaGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
