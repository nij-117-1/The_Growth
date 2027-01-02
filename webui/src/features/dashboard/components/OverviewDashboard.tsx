/**
 * The Overview dashboard: what to do today, then tasks and goals, skills, and the Personal and
 * General apps. The authenticated layout already provides <main> and page padding.
 */
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusWindow } from "@/features/activity-log/components/StatusWindow";
import { readActivity, readQuestSettings } from "@/features/activity-log/lib/store";
import { score } from "@/features/activity-log/lib/xp";
import { resolveProfile } from "@/features/ai/lib/llm";
import { readAnnouncement } from "@/features/announcement/store";
import { AssistantBox } from "@/features/assistant/components/AssistantBox";
import { hasAdminRole } from "@/features/auth/lib/policy";
import { findUserByUsername, getUsers } from "@/features/auth/lib/user-store";
import { BodyTodayCard } from "@/features/body/components/BodyTodayCard";
import { CategoryCards } from "@/features/dashboard/components/CategoryCards";
import { ContinueSection } from "@/features/dashboard/components/ContinueSection";
import { DashboardNotices } from "@/features/dashboard/components/DashboardNotices";
import { DailyQuote, DailyQuoteSkeleton } from "@/features/dashboard/components/DailyQuote";
import { DailyScheduleCard } from "@/features/dashboard/components/DailyScheduleCard";
import { PendingTasksSection } from "@/features/dashboard/components/PendingTasksSection";
import { QuickActions } from "@/features/dashboard/components/QuickActions";
import { RandomPromiseCard } from "@/features/dashboard/components/RandomPromiseCard";
import { SkillStatusPanel } from "@/features/dashboard/components/SkillStatusPanel";
import { PLACES, SETTINGS_LINKS } from "@/features/dashboard/lib/hubs";
import { HowNow } from "@/features/gym/feel/components/HowNow";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope, getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadDashboardPromises, loadDashboardTasks } from "@/features/promise-land/lib/dashboard-data";
import { loadCatalogue, sectionOf } from "@/features/dashboard/lib/catalogue";
import { skillRows } from "@/features/skill-workspace/lib/skill-overview";
import { loadToday } from "@/features/today/lib/data";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { dateKey as scheduleDateKey } from "@/features/tools/daily-schedule/lib/dates";
import { HABIT_NAMESPACE, normalizeHabitData } from "@/features/tools/daily-schedule/lib/habits";
import { readUserData } from "@/features/user-data/lib/user-data-store";
import { cn } from "@/lib/utils";

const CARD = "rounded-2xl border border-border bg-card p-4 sm:p-5";
const LINK =
  "inline-flex min-h-11 items-center rounded-md font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the one-line quote replaces the motivation card so the next step is near the top; the "More places" grid is collapsed (the navbar's More menu lists the same places); the rest keeps the Overview's sections and their order.
export async function OverviewDashboard({ denied }: { denied: boolean }) {
  const identity = await validateIdentity();
  const isAdmin = hasAdminRole(identity.groups);

  const { categories } = await loadCatalogue(identity.username);
  // Skill categories are covered by By skill, so the Overview shows only Personal and General.
  const cards = [sectionOf(categories, "Personal"), sectionOf(categories, "General")];

  const now = new Date();
  const today = dateKey(now);
  const scope = await getMasterSubjectScope(identity.username);
  // A failed read shows as missing data on the dashboard, not as a broken page.
  const [day, promises, tasks, announcement, account, aiProfile, users, subjects, log, questSettings, habitStored] = await Promise.all([
    loadToday(identity.username, now),
    loadDashboardPromises(identity.username),
    loadDashboardTasks(identity.username, Number.MAX_SAFE_INTEGER),
    readAnnouncement(),
    findUserByUsername(identity.username),
    resolveProfile(identity.username, null).catch(() => null),
    isAdmin ? getUsers().catch(() => null) : null,
    getMasterSubjectsForUser(identity.username).catch(() => ({ subjects: [], activeId: null })),
    readActivity(identity.username).then(
      (entries) => ({ entries, failed: false }),
      (error) => {
        console.error("[activity-log] Could not read:", error);
        return { entries: null, failed: true };
      },
    ),
    readQuestSettings(identity.username),
    readUserData<unknown>(identity.username, HABIT_NAMESPACE, null),
  ]);
  const { goal } = day;
  const schedule = normalizeHabitData(habitStored);
  const needsGoal = goal !== null && goal.value === null;
  const quest = questSettings.system;
  const skills = skillRows(subjects.subjects, log.entries, scope.legacyId, today);
  const pendingUsers = users ? users.filter((user) => !user.active && user.pendingApproval).length : 0;
  const places = [...PLACES.filter((place) => !place.adminOnly || isAdmin), ...SETTINGS_LINKS];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 sm:space-y-6">
      {/* The h1 below already names the page; an empty navbar title avoids repeating it.
          It must still be set, because the title persists from the previous page. */}
      <SetPageTitle title="" />

      {/* The page title is visually hidden: the greeting is the visible heading. */}
      <h1 className="sr-only">Overview</h1>
      <p className="break-words text-sm text-muted-foreground sm:text-base">
        Welcome back, <span className="font-medium text-foreground">{identity.username}</span>.
      </p>

      {/* Own boundary: the external quote call must not hold back the rest of the page.
          One quiet line under the greeting; the promise and task cards follow it. */}
      <Suspense fallback={<DailyQuoteSkeleton />}>
        <DailyQuote />
      </Suspense>

      <DashboardNotices
        denied={denied && !isAdmin}
        mustChangePassword={Boolean(account?.mustChangePassword)}
        announcement={announcement?.markdown ?? null}
      />
      {!aiProfile?.modelName && (
        <p className="text-sm">
          AI is not set up, so AI features will not work. <Link href="/settings/ai" className={LINK}>Set up AI</Link>
        </p>
      )}
      {pendingUsers > 0 && (
        <p className="text-sm">
          {pendingUsers} {pendingUsers === 1 ? "account is" : "accounts are"} waiting for approval.{" "}
          <Link href="/admin/users?status=pending" className={LINK}>Review</Link>
        </p>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* Main column: the goal, then a random promise and pending tasks, the daily schedule, then the assistant. */}
        <div className="min-w-0 space-y-4">
          {goal === null && (
            <p role="alert" className="text-sm text-destructive">
              Your goal could not be loaded. Nothing was lost or changed.
            </p>
          )}
          {goal?.value && (
            <section aria-labelledby="today-goal" className={`${CARD} flex flex-wrap items-center justify-between gap-x-4 gap-y-1`}>
              <div className="min-w-0">
                <h2 id="today-goal" className="text-sm text-muted-foreground">Your goal</h2>
                <p className="break-words text-lg font-semibold">{goal.value.goal}</p>
                {(goal.value.minutesPerDay !== null || goal.value.subjectName) && (
                  <p className="break-words text-sm text-muted-foreground">
                    {[goal.value.minutesPerDay !== null && `${goal.value.minutesPerDay} minutes a day`, goal.value.subjectName && `Studying ${goal.value.subjectName}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              </div>
              <Link href="/start" className={LINK}>Change goal</Link>
            </section>
          )}
          {needsGoal && (
            <section aria-labelledby="today-set-goal" className={`${CARD} flex flex-wrap items-center justify-between gap-3`}>
              <div className="min-w-0">
                <h2 id="today-set-goal" className="text-lg font-semibold">What do you want to become?</h2>
                <p className="text-sm text-muted-foreground">Say it once. It takes about two minutes and shapes your path and tools.</p>
              </div>
              <Button asChild size="lg" className="min-h-11 max-sm:w-full">
                <Link href="/start">Set my goal</Link>
              </Button>
            </section>
          )}

          <div className="grid items-start gap-4 sm:grid-cols-2">
            <RandomPromiseCard open={promises.open} doneCount={promises.doneCount} today={today} />
            <PendingTasksSection items={tasks.items.slice(0, 3)} openCount={tasks.openCount} today={today} />
          </div>
          <DailyScheduleCard data={schedule} today={scheduleDateKey(now)} />
          <section aria-labelledby="today-ask" className={`${CARD} space-y-2`}>
            <h2 id="today-ask" className="text-lg font-semibold">What do you want to do?</h2>
            <AssistantBox />
          </section>
        </div>
        {/* Side column: your level and status, how you feel now, and your body. */}
        <div className="min-w-0 space-y-4">
          {quest && <StatusWindow name={identity.username} result={log.entries ? score(log.entries) : null} />}
          <HowNow />
          <BodyTodayCard username={identity.username} />
        </div>
      </div>

      <ContinueSection />
      <SkillStatusPanel rows={skills} logFailed={log.failed} />
      <QuickActions />
      <CategoryCards categories={cards} />

      {/* Collapsed by default: these places are also in the navbar's More menu. */}
      <details className="group rounded-2xl border border-border bg-card p-4 sm:p-5">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-md text-lg font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          More places ({places.length})
          <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
        </summary>
        <nav aria-label="More places" className="mt-3">
          <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
            {places.map((place) => (
              <li key={place.href} className="min-w-0">
                <Link href={place.href} className="group/place flex h-full min-h-16 items-center gap-3 rounded-xl border border-border bg-background p-3 outline-none hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring">
                  <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-lg border", place.accent)}>
                    <place.icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold group-hover/place:text-primary">{place.title}</span>
                    <span className="line-clamp-2 text-xs text-muted-foreground max-sm:hidden">{place.description}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground max-sm:hidden" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </details>
    </div>
  );
}
