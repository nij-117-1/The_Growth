/**
 * Dashboard in two modes: Overview (today's work, skills and apps, the default) and By skill
 * (a board per skill with only the apps and agents the user picked).
 * The choice is read from the cookie on the server, so the page does not flicker.
 */
import { Metadata } from "next";
import { cookies } from "next/headers";
import { OverviewDashboard } from "@/features/dashboard/components/OverviewDashboard";
import { ViewToggle } from "@/features/dashboard/components/ViewToggle";
import { SkillDashboard } from "@/features/skill-workspace/components/SkillDashboard";
import { DASHBOARD_VIEW_COOKIE, resolveView } from "@/features/dashboard/lib/view";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Dashboard",
  description: "What to do today, your skills, and your apps.",
};

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const [{ view, denied }, cookieStore] = await Promise.all([searchParams, cookies()]);
  const current = resolveView(view, cookieStore.get(DASHBOARD_VIEW_COOKIE)?.value);
  const Dashboard = current === "skill" ? SkillDashboard : OverviewDashboard;

  return (
    <div className="space-y-3">
      <div className="mx-auto w-full max-w-6xl">
        <ViewToggle current={current} />
      </div>
      <Dashboard denied={denied === "admin"} />
    </div>
  );
}
