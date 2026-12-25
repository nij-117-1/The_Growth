// src/app/(authenticated)/dashboard/page.tsx
/**
 * Dashboard: greeting, continue where you left off, quick actions, area cards, settings.
 * The authenticated layout already provides <main> and page padding.
 */
import { Suspense } from "react";
import Link from "next/link";
import { Metadata } from "next";
import { ArrowRight, KeyRound } from "lucide-react";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { hasAdminRole } from "@/features/auth/lib/policy";
import { findUserByUsername, getUsers } from "@/features/auth/lib/user-store";
import { FormMessage } from "@/features/auth/components/form-message";
import { resolveProfile } from "@/features/ai/lib/llm";
import { AnnouncementBanner } from "@/features/announcement/announcement-banner";
import { readAnnouncement } from "@/features/announcement/store";
import { KpiStrip } from "@/features/dashboard/components/KpiStrip";
import { isOverdue } from "@/features/tools/tasks/lib/tasks";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getPages } from "@/features/masteradmin/admin/actions/page-actions";
import { ContinueSection } from "@/features/dashboard/components/ContinueSection";
import { MotivationQuote, MotivationQuoteSkeleton } from "@/features/dashboard/components/MotivationQuote";
import { QuickActions } from "@/features/dashboard/components/QuickActions";
import { HubGrid } from "@/features/dashboard/components/HubGrid";
import { PromisesSection } from "@/features/dashboard/components/PromisesSection";
import { PendingTasksSection } from "@/features/dashboard/components/PendingTasksSection";
import { HUBS, SETTINGS_LINKS, hubPages } from "@/features/dashboard/lib/hubs";
import { loadDashboardPromises, loadDashboardTasks } from "@/features/promise-land/lib/dashboard-data";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Jump into the Learning, Practice, Linguistic, Tools, and Admin areas from one place.",
};

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const identity = await validateIdentity();
  const isAdmin = hasAdminRole(identity.groups);
  const { denied } = await searchParams;

  let pages: { href: string }[] = [];
  try {
    pages = await getPages();
  } catch (error) {
    console.error("[Dashboard] Error loading pages:", error);
  }

  const visibleHubs = HUBS.filter((hub) => !hub.adminOnly || isAdmin);
  const totalTools = visibleHubs.reduce((sum, hub) => sum + hubPages(hub, pages).length, 0);
  const masterSubject = (await getMasterSubjectScope(identity.username)).subject;
  const today = dateKey(new Date());
  // A failed read shows as missing data on the dashboard, not as a broken page.
  const [promises, tasks, announcement, account, aiProfile, users] = await Promise.all([
    loadDashboardPromises(identity.username),
    loadDashboardTasks(identity.username, Number.MAX_SAFE_INTEGER),
    readAnnouncement(),
    identity.authSource === "local" ? findUserByUsername(identity.username) : undefined,
    resolveProfile(identity.username, null).catch(() => null),
    isAdmin ? getUsers().catch(() => null) : null,
  ]);

  return (
    <div className="mx-auto w-full max-w-[90rem] space-y-5 sm:space-y-8">
      {/* The h1 below already names the page; an empty navbar title avoids repeating it.
          It must still be set, because the title persists from the previous page. */}
      <SetPageTitle title="" />

      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, <span className="font-medium text-foreground">{identity.username}</span>.{" "}
          {totalTools} tools across {visibleHubs.length} areas.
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

      {denied === "admin" && !isAdmin && (
        <FormMessage tone="info">That page is for admins. Ask one if you need access.</FormMessage>
      )}
      {account?.mustChangePassword && (
        <FormMessage tone="info">
          An admin set your password.{" "}
          <Link href="/settings/account" className="font-medium text-primary underline underline-offset-4 pointer-coarse:py-3.5">Change it now</Link>.
        </FormMessage>
      )}
      {announcement && <AnnouncementBanner markdown={announcement.markdown} />}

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

      <HubGrid hubs={visibleHubs} pages={pages} />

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
