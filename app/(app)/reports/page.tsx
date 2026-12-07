import type { Metadata } from "next";
import { PendingRouteCard } from "@/components/layout/pending-route-card";

export const metadata: Metadata = {
  title: "Reports",
};

export default function ReportsPage() {
  return (
    <PendingRouteCard
      title="Financial Reports & Exports"
      description="Analyze multi-month cashflow, savings rates, category spending, and CSV exports."
      milestoneLabel="Pending: Milestone 4"
      plannedHighlights={[
        "Multi-month income, expense, and net savings summary",
        "Top expense categories breakdown",
        "CSV export preview for filtered periods",
      ]}
    />
  );
}
