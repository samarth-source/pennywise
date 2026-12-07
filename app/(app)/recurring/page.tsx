import type { Metadata } from "next";
import { PendingRouteCard } from "@/components/layout/pending-route-card";

export const metadata: Metadata = {
  title: "Recurring",
};

export default function RecurringPage() {
  return (
    <PendingRouteCard
      title="Recurring Transactions"
      description="Review automated salary deposits, rent, SIPs, utilities, and subscriptions."
      milestoneLabel="Pending: Milestone 4"
      plannedHighlights={[
        "Active and paused recurring income/expense rules",
        "Frequency cadence and next scheduled run dates",
        "Monthly recurring commitment overview",
      ]}
    />
  );
}
