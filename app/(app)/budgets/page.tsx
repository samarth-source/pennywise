import type { Metadata } from "next";
import { PendingRouteCard } from "@/components/layout/pending-route-card";

export const metadata: Metadata = {
  title: "Budgets",
};

export default function BudgetsPage() {
  return (
    <PendingRouteCard
      title="Monthly Budgets"
      description="Monitor category spending limits with amber warnings and over-budget indicators."
      milestoneLabel="Pending: Milestone 4"
      plannedHighlights={[
        "Monthly INR spending caps per expense category",
        "Progress bars with 80% warning and exceeded indicators",
        "Reconciled spent vs. remaining paise summaries",
      ]}
    />
  );
}
