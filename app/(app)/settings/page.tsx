import type { Metadata } from "next";
import { PendingRouteCard } from "@/components/layout/pending-route-card";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <PendingRouteCard
      title="Account & Preferences"
      description="Manage your PennyWise account settings, default INR currency, and fiscal month start day."
      milestoneLabel="Pending: Milestone 4"
      plannedHighlights={[
        "Authenticated profile summary",
        "Default currency configuration (INR ₹)",
        "Fiscal month cycle start day preference",
      ]}
    />
  );
}
