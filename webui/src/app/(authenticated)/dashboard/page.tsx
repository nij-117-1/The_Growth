/**
 * The main dashboard (/dashboard) is Dashboard v2: your level, what to do today, your skills and your apps.
 * Design: docs/v3.2/dashboard.md.
 */
import { Metadata } from "next";
import { DashboardV2 } from "@/features/dashboard-v2/components/DashboardV2";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your level, what to do today, your skills, and your apps.",
};

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const { denied } = await searchParams;
  return <DashboardV2 denied={denied === "admin"} />;
}
