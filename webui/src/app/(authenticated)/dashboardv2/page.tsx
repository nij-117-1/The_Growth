/**
 * Dashboard v2 at /dashboardv2. Runs beside /dashboard (which is unchanged) until it is ready to replace it.
 * Design: docs/v3.2/dashboard.md.
 */
import { Metadata } from "next";
import { DashboardV2 } from "@/features/dashboard-v2/components/DashboardV2";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Dashboard v2",
  description: "Your level, what to do today, your skills, and your apps.",
};

export default function DashboardV2Page() {
  return <DashboardV2 />;
}
