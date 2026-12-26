/**
 * Dashboard in three modes: Focus (what to do today, the default), Overview (every area),
 * and By skill (a board per skill with only the apps and agents the user picked).
 * The choice is read from the cookie on the server, so the page does not flicker.
 */
import { Metadata } from "next";
import { cookies } from "next/headers";
import { OverviewDashboard } from "@/features/dashboard/components/OverviewDashboard";
import { ViewToggle } from "@/features/dashboard/components/ViewToggle";
import { BodyTodayCard } from "@/features/body/components/BodyTodayCard";
import { SkillDashboard } from "@/features/skill-workspace/components/SkillDashboard";
import { DASHBOARD_VIEW_COOKIE, resolveView } from "@/features/dashboard/lib/view";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { FocusDashboard } from "@/features/today/components/FocusDashboard";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Dashboard",
  description: "What to do today, or jump into any area of the app.",
};

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const [{ view, denied }, cookieStore] = await Promise.all([searchParams, cookies()]);
  const current = resolveView(view, cookieStore.get(DASHBOARD_VIEW_COOKIE)?.value);
  const Dashboard = { focus: FocusDashboard, overview: OverviewDashboard, skill: SkillDashboard }[current];

  const username = current === "focus" ? (await validateIdentity()).username : null;

  return (
    <div className="space-y-3">
      <div className={`mx-auto w-full ${current === "focus" ? "max-w-5xl" : current === "skill" ? "max-w-6xl" : "max-w-[90rem]"}`}>
        <ViewToggle current={current} />
      </div>
      <Dashboard denied={denied === "admin"} />
      {username && (
        <div className="mx-auto w-full max-w-5xl">
          <BodyTodayCard username={username} />
        </div>
      )}
    </div>
  );
}
