"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { buildTransactionsCsv } from "@/lib/format/csv";
import {
  calculatePercentDelta,
  calculatePercentageTenths,
  formatINR,
} from "@/lib/format/currency";
import { formatMonthLabel } from "@/lib/format/dates";
import { useMockFinance } from "@/components/providers/mock-finance-provider";
import { SessionNoticeBanner } from "@/components/layout/session-notice-banner";
import { CategoryBreakdownChart } from "@/components/dashboard/category-breakdown-chart";
import { IncomeExpenseChart } from "@/components/dashboard/income-expense-chart";
import { SavingsTrendChart } from "@/features/reports/components/savings-trend-chart";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function ReportsView() {
  const { getReportsForPeriod, getFilteredTransactions } = useMockFinance();
  const [selectedMonth, setSelectedMonth] = useState<string>("all");
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const report = useMemo(
    () => getReportsForPeriod(selectedMonth),
    [getReportsForPeriod, selectedMonth],
  );

  const periodTransactions = useMemo(
    () =>
      getFilteredTransactions({
        monthKey: selectedMonth,
        sortBy: "date_desc",
      }),
    [getFilteredTransactions, selectedMonth],
  );

  const monthComparisons = useMemo(() => {
    const ordered = [...report.months];
    return ordered.map((point, index) => {
      const prev = index > 0 ? ordered[index - 1] : null;
      return {
        ...point,
        savingsRate: calculatePercentageTenths(
          Math.max(0, point.savingsPaise),
          point.incomePaise,
        ),
        incomeDelta: prev
          ? calculatePercentDelta(point.incomePaise, prev.incomePaise)
          : null,
        expenseDelta: prev
          ? calculatePercentDelta(point.expensesPaise, prev.expensesPaise)
          : null,
      };
    });
  }, [report.months]);

  const periodLabel =
    selectedMonth === "all"
      ? `All ${report.months.length} Months`
      : formatMonthLabel(selectedMonth, true);

  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(periodTransactions);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `pennywise-transactions-${selectedMonth}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    setExportStatus(
      `Downloaded ${periodTransactions.length} transaction(s) for ${periodLabel}.`,
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Reports & Analytics
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Analyze cashflow, category breakdowns, savings trends, and export
            clean CSV statements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={selectedMonth}
            onValueChange={(value) => {
              setSelectedMonth(value);
              setExportStatus(null);
            }}
          >
            <SelectTrigger className="w-44" aria-label="Select report period">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                All Available ({report.months.length}m)
              </SelectItem>
              {[...report.months].reverse().map((point) => (
                <SelectItem key={point.monthKey} value={point.monthKey}>
                  {formatMonthLabel(point.monthKey, true)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            onClick={handleExportCsv}
            disabled={periodTransactions.length === 0}
            className="gap-2"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV ({periodTransactions.length})
          </Button>
        </div>
      </div>

      <SessionNoticeBanner />

      {exportStatus && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-200">
          {exportStatus}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Total Income ({periodLabel})
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatINR(report.totalIncomePaise)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Total Expenses ({periodLabel})
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-orange-600 dark:text-orange-400">
              {formatINR(report.totalExpensesPaise)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Net Savings
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
              {formatINR(report.netSavingsPaise, { showSign: true })}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Savings Rate
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {report.overallSavingsRatePercent.toFixed(1)}%
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <div className="min-w-0 lg:col-span-4">
          <IncomeExpenseChart data={report.months} />
        </div>
        <div className="min-w-0 lg:col-span-3">
          <CategoryBreakdownChart
            data={report.topExpenseCategories}
            totalExpensesPaise={report.totalExpensesPaise}
            periodLabel={periodLabel}
          />
        </div>
      </div>

      <SavingsTrendChart data={report.months} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Month-over-Month Cashflow Comparison
          </CardTitle>
          <CardDescription>
            Income, expenses, net savings, and month-over-month deltas in INR
          </CardDescription>
        </CardHeader>
        <CardContent>
          {monthComparisons.length === 0 ? (
            <div className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
              No monthly comparison data available.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Month</TableHead>
                  <TableHead className="text-right">Income</TableHead>
                  <TableHead className="text-right">Income MoM</TableHead>
                  <TableHead className="text-right">Expenses</TableHead>
                  <TableHead className="text-right">Expense MoM</TableHead>
                  <TableHead className="text-right">Net Savings</TableHead>
                  <TableHead className="text-right">Savings Rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...monthComparisons].reverse().map((row) => (
                  <TableRow
                    key={row.monthKey}
                    className={cn(
                      selectedMonth === row.monthKey && "bg-accent/50",
                    )}
                  >
                    <TableCell className="whitespace-nowrap font-medium text-foreground">
                      {formatMonthLabel(row.monthKey, true)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatINR(row.incomePaise)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right text-xs tabular-nums">
                      {row.incomeDelta === null ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <span
                          className={
                            row.incomeDelta >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-orange-600 dark:text-orange-400"
                          }
                        >
                          {row.incomeDelta > 0 ? "+" : ""}
                          {row.incomeDelta.toFixed(1)}%
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-medium tabular-nums text-orange-600 dark:text-orange-400">
                      {formatINR(row.expensesPaise)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right text-xs tabular-nums">
                      {row.expenseDelta === null ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <span
                          className={
                            row.expenseDelta <= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-orange-600 dark:text-orange-400"
                          }
                        >
                          {row.expenseDelta > 0 ? "+" : ""}
                          {row.expenseDelta.toFixed(1)}%
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums text-foreground">
                      {formatINR(row.savingsPaise, { showSign: true })}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums text-muted-foreground">
                      {row.savingsRate.toFixed(1)}%
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
