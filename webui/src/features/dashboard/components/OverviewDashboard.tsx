/**
 * The Overview (classic) dashboard: greeting, continue where you left off, quick actions, apps by goal, settings.
 * The authenticated layout already provides <main> and page padding.
 */
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, KeyRound } from "lucide-react";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { hasAdminRole } from "@/features/auth/lib/policy";
import { findUserByUsername, getUsers } from "@/features/auth/lib/user-store";
import { resolveProfile } from "@/features/ai/lib/llm";
import { DashboardNotices } from "@/features/dashboard/components/DashboardNotices";
import { readAnnouncement } from "@/features/announcement/store";
import { KpiStrip } from "@/features/dashboard/components/KpiStrip";
import { isOverdue } from "@/features/tools/tasks/lib/tasks";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getPages } from "@/features/masteradmin/admin/actions/page-actions";
import { ContinueSection } from "@/features/dashboard/components/ContinueSection";
import { MotivationQuote, MotivationQuoteSkeleton } from "@/features/dashboard/components/MotivationQuote";
import { QuickActions } from "@/features/dashboard/components/QuickActions";
import { CategoryGrid } from "@/features/dashboard/components/CategoryGrid";
import { PromisesSection } from "@/features/dashboard/components/PromisesSection";
import { PendingTasksSection } from "@/features/dashboard/components/PendingTasksSection";
import { PLACES, SETTINGS_LINKS } from "@/features/dashboard/lib/hubs";
import { listWorkspaceAgents } from "@/features/skill-workspace/lib/agents";
import { buildAgents, buildApps, byCategory, withReplacements } from "@/features/skill-workspace/lib/catalog";
import { skillRows } from "@/features/skill-workspace/lib/skill-overview";
import { SkillStatusPanel } from "@/features/dashboard/components/SkillStatusPanel";
import { readActivity } from "@/features/activity-log/lib/store";
import { loadDashboardPromises, loadDashboardTasks } from "@/features/promise-land/lib/dashboard-data";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { getMasterSubjectScope, getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { cn } from "@/lib/utils";

export async function OverviewDashboard({ denied }: { denied: boolean }) {
  const identity = await validateIdentity();
  const isAdmin = hasAdminRole(identity.groups);

  let pages: Awaited<ReturnType<typeof getPages>> = [];
  try {
    pages = await getPages();
  } catch (error) {
    console.error("[Dashboard] Error loading pages:", error);
  }

  // The same list as "By skill": an app is left out when a switched-on agent has taken it over.
  const agents = await listWorkspaceAgents(identity.username).catch((error) => {
    console.error("[Dashboard] Could not load agents:", error);
    return [];
  });
  const { apps } = withReplacements(buildApps(pages), buildAgents(agents));
  const categories = byCategory(apps);
  // Skill categories are covered by By skill, so the Overview shows only Personal and General here.
  const personal = categories.filter((category) => category.title === "Personal");
  const general = categories.filter((category) => category.title === "General");
  const scope = await getMasterSubjectScope(identity.username);
  const masterSubject = scope.subject;
  const today = dateKey(new Date());
  // A failed read shows as missing data on the dashboard, not as a broken page.
  const [promises, tasks, announcement, account, aiProfile, users, subjects, log] = await Promise.all([
    loadDashboardPromises(identity.username),
    loadDashboardTasks(identity.username, Number.MAX_SAFE_INTEGER),
    readAnnouncement(),
    findUserByUsername(identity.username),
    resolveProfile(identity.username, null).catch(() => null),
    isAdmin ? getUsers().catch(() => null) : null,
    getMasterSubjectsForUser(identity.username).catch(() => ({ subjects: [], activeId: null })),
    readActivity(identity.username).then((entries) => ({ entries, failed: false })).catch(() => ({ entries: null, failed: true })),
  ]);
  const skills = skillRows(subjects.subjects, log.entries, scope.legacyId, today);

  return (
    <div className="mx-auto w-full max-w-[90rem] space-y-5 sm:space-y-8">
      {/* The h1 below already names the page; an empty navbar title avoids repeating it.
          It must still be set, because the title persists from the previous page. */}
      <SetPageTitle title="" />

      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, <span className="font-medium text-foreground">{identity.username}</span>.{" "}
          {apps.length} apps in {categories.length} categories.
        </p>
        <p className="text-sm text-muted-foreground">
          {masterSubject ? (
            <>
              Studying <span className="font-medium text-foreground">{masterSubject.name}</span>.{" "}
              <Link href="/learning" className="font-medium text-primary underline-offset-4 hover:underline max-sm:inline-flex max-sm:min-h-11 max-sm:items-center">
                Change subject
              </Link>
            </>
          ) : (
            <Link href="/learning" className="font-medium text-primary underline-offset-4 hover:underline max-sm:inline-flex max-sm:min-h-11 max-sm:items-center">
              Choose a master subject
            </Link>
          )}
        </p>
      </header>

      {/* Own boundary: the external quote call must not hold back the rest of the page.
          It sits right under the header so the motivation is the first thing seen. */}
      <Suspense fallback={<MotivationQuoteSkeleton />}>
        <MotivationQuote />
      </Suspense>

      <DashboardNotices
        denied={denied && !isAdmin}
        mustChangePassword={Boolean(account?.mustChangePassword)}
        announcement={announcement?.markdown ?? null}
      />

      <KpiStrip
        openTasks={tasks.openCount}
        overdueTasks={tasks.items.filter((task) => isOverdue(task, today)).length}
        openGoals={promises.open.length}
        overdueGoals={promises.open.filter((item) => item.dueDate !== null && item.dueDate < today).length}
        aiModel={aiProfile?.modelName ?? null}
        pendingUsers={users ? users.filter((u) => !u.active && u.pendingApproval).length : null}
      />

      <ContinueSection />
      <QuickActions />

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <PromisesSection open={promises.open} doneCount={promises.doneCount} today={today} />
        <PendingTasksSection items={tasks.items.slice(0, 5)} openCount={tasks.openCount} today={today} />
      </div>

      <SkillStatusPanel rows={skills} logFailed={log.failed} />

      {personal.length > 0 && <CategoryGrid categories={personal} heading="Personal" headingId="personal-heading" />}

      <CategoryGrid
        categories={general}
        heading="General tools"
        headingId="general-heading"
        places={PLACES.filter((place) => !place.adminOnly || isAdmin)}
      />

      <section aria-labelledby="settings-heading">
        <h2 id="settings-heading" className="mb-3 flex items-center gap-2 text-lg font-semibold">
          <KeyRound className="size-5 text-muted-foreground" aria-hidden="true" />
          Settings
        </h2>
        <ul className="grid grid-cols-1 max-md:divide-y max-md:divide-border max-md:overflow-hidden max-md:rounded-2xl max-md:border max-md:border-border md:grid-cols-2 md:gap-3">
          {SETTINGS_LINKS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="group flex items-center gap-3 bg-card p-3 outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring max-md:focus-visible:ring-inset sm:gap-4 sm:p-5 md:rounded-2xl md:border md:border-border"
              >
                <span className={cn("inline-flex size-11 shrink-0 items-center justify-center rounded-xl border", item.accent)}>
                  <item.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold group-hover:text-primary">{item.title}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{item.description}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

    </div>
  );
}
