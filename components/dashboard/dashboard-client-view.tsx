"use client";

import {
  CalendarDays,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { formatINR } from "@/lib/format/currency";
import type { DashboardData } from "@/lib/types/finance";
import { useMockFinance } from "@/components/providers/mock-finance-provider";
import { SessionNoticeBanner } from "@/components/layout/session-notice-banner";
import { Badge } from "@/components/ui/badge";
import { BudgetOverviewCard } from "@/components/dashboard/budget-overview-card";
import { CategoryBreakdownChart } from "@/components/dashboard/category-breakdown-chart";
import { IncomeExpenseChart } from "@/components/dashboard/income-expense-chart";
import { RecentTransactionsCard } from "@/components/dashboard/recent-transactions-card";
import { StatCard } from "@/components/dashboard/stat-card";

interface DashboardClientViewProps {
  displayName: string;
  initialData: DashboardData;
}

export function DashboardClientView({
  displayName,
  initialData,
}: DashboardClientViewProps) {
  const { dashboardData, hasSessionChanges } = useMockFinance();
  const data = hasSessionChanges ? dashboardData : initialData;
  const { stats } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Welcome back, {displayName}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Here is your INR cashflow summary, category spending, and budget
            progress.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Badge
            variant="outline"
            className="gap-1.5 border-primary/25 bg-accent/60 px-3 py-1 text-xs font-medium text-accent-foreground"
          >
            <CalendarDays
              className="h-3.5 w-3.5 text-primary"
              aria-hidden="true"
            />
            <span>Reporting: {stats.monthLabel}</span>
          </Badge>
          <Badge variant="secondary" className="text-xs font-normal">
            {hasSessionChanges ? "Session Edited" : "Sample Data"}
          </Badge>
        </div>
      </div>

      {hasSessionChanges && <SessionNoticeBanner />}

      <section
        aria-label="Key financial metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          title="Total Balance"
          formattedValue={formatINR(stats.totalBalancePaise)}
          icon={Wallet}
          tone="primary"
          footnote={`Net ${formatINR(stats.monthlySavingsPaise, { showSign: true })} this month`}
        />

        <StatCard
          title="Monthly Income"
          formattedValue={formatINR(stats.totalIncomePaise)}
          icon={TrendingUp}
          tone="income"
          deltaPercent={stats.incomeDeltaPercent}
        />

        <StatCard
          title="Monthly Expenses"
          formattedValue={formatINR(stats.totalExpensesPaise)}
          icon={TrendingDown}
          tone="expense"
          deltaPercent={stats.expenseDeltaPercent}
          invertDeltaColors
        />

        <StatCard
          title="Monthly Savings"
          formattedValue={formatINR(stats.monthlySavingsPaise)}
          icon={PiggyBank}
          tone="savings"
          deltaPercent={stats.savingsDeltaPercent}
          footnote={`${stats.savingsRatePercent.toFixed(1)}% rate`}
        />
      </section>

      <section
        aria-label="Financial charts"
        className="grid gap-6 lg:grid-cols-7"
      >
        <div className="min-w-0 lg:col-span-4">
          <IncomeExpenseChart data={data.cashflowSeries} />
        </div>
        <div className="min-w-0 lg:col-span-3">
          <CategoryBreakdownChart
            data={data.expenseBreakdown}
            totalExpensesPaise={stats.totalExpensesPaise}
            periodLabel={stats.monthLabel}
          />
        </div>
      </section>

      <section
        aria-label="Recent activity and budgets"
        className="grid gap-6 lg:grid-cols-2"
      >
        <RecentTransactionsCard transactions={data.recentTransactions} />
        <BudgetOverviewCard
          budgets={data.budgetOverview}
          periodLabel={stats.monthLabel}
        />
      </section>
    </div>
  );
}
