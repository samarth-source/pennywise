import type { Metadata } from "next";
import { PendingRouteCard } from "@/components/layout/pending-route-card";

export const metadata: Metadata = {
  title: "Transactions",
};

export default function TransactionsPage() {
  return (
    <PendingRouteCard
      title="Transactions Ledger"
      description="Search, filter, and manage your income and expense entries in INR."
      milestoneLabel="Pending: Milestone 4"
      plannedHighlights={[
        "Searchable income & expense ledger with Indian Rupee formatting",
        "Filters by transaction type, category, and month",
        "Category tags and recurring entry indicators",
      ]}
    />
  );
}
