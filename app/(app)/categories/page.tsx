import type { Metadata } from "next";
import { PendingRouteCard } from "@/components/layout/pending-route-card";

export const metadata: Metadata = {
  title: "Categories",
};

export default function CategoriesPage() {
  return (
    <PendingRouteCard
      title="Transaction Categories"
      description="Organize your income and expense categories with icons, colors, and volume summaries."
      milestoneLabel="Pending: Milestone 4"
      plannedHighlights={[
        "Income and expense category groups",
        "Transaction counts and total INR volume per category",
        "Warm fintech color badges and Lucide icons",
      ]}
    />
  );
}
