/**
 * Dashboard v2, the main dashboard at /dashboard (docs/v3.2/dashboard.md).
 *
 * Adopted design (design-lab, 2027-01-02). Differs on purpose: the motivation line leads the page;
 * the level card is one compact strip (level, progress, goal, and area levels as chips) instead of
 * a tall card; Promise, Pending tasks and Daily schedule sit in one row on desktop; the separate
 * Tasks button is gone because each card links to its own list. Skills and apps keep their order.
 */
import Link from "next/link";
import { Suspense } from "react";
import { MotivationQuote, MotivationQuoteSkeleton } from "@/features/dashboard/components/MotivationQuote";
import { Progress } from "@/components/ui/progress";
import { resolveProfile } from "@/features/ai/lib/llm";
import { readActivity } from "@/features/activity-log/lib/store";
import { score } from "@/features/activity-log/lib/xp";
import { AREA_LABELS, AREAS } from "@/features/activity-log/types";
import { readAnnouncement } from "@/features/announcement/store";
import { findUserByUsername } from "@/features/auth/lib/user-store";
import { DailyScheduleCard } from "@/features/dashboard/components/DailyScheduleCard";
import { DashboardNotices } from "@/features/dashboard/components/DashboardNotices";
import { PendingTasksSection } from "@/features/dashboard/components/PendingTasksSection";
import { RandomPromiseCard } from "@/features/dashboard/components/RandomPromiseCard";
import { loadCatalogue } from "@/features/dashboard/lib/catalogue";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { loadDashboardPromises, loadDashboardTasks } from "@/features/promise-land/lib/dashboard-data";
import { categoryHref } from "@/features/navigation/lib/category-nav";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadToday } from "@/features/today/lib/data";
import { dateKey as scheduleDateKey } from "@/features/tools/daily-schedule/lib/dates";
import { HABIT_NAMESPACE, normalizeHabitData } from "@/features/tools/daily-schedule/lib/habits";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { listSkills } from "@/features/user-data/lib/skill-store";
import { readUserData } from "@/features/user-data/lib/user-data-store";
import { V2SkillsPanel } from "./V2SkillsPanel";

const CARD = "rounded-2xl border border-border bg-card p-4 sm:p-5";
const LINK =
  "inline-flex min-h-11 items-center rounded-md font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";

export async function DashboardV2({ denied = false }: { denied?: boolean }) {
  const identity = await validateIdentity();
  const now = new Date();
  const today = dateKey(now);

  // A failed read shows as missing data on the page, not as a broken page.
  const [day, skills, log, account, aiProfile, announcement, catalogue, promises, tasks, habitStored] = await Promise.all([
    loadToday(identity.username, now),
    listSkills(identity.username).catch((error) => {
      console.error("[dashboard-v2] Could not read the skills:", error);
      return null;
    }),
    readActivity(identity.username).then(
      (entries) => ({ entries, failed: false }),
      (error) => {
        console.error("[dashboard-v2] Could not read the activity log:", error);
        return { entries: null, failed: true };
      },
    ),
    findUserByUsername(identity.username),
    resolveProfile(identity.username, null).catch(() => null),
    readAnnouncement(),
    loadCatalogue(identity.username),
    loadDashboardPromises(identity.username),
    loadDashboardTasks(identity.username, Number.MAX_SAFE_INTEGER),
    readUserData<unknown>(identity.username, HABIT_NAMESPACE, null),
  ]);

  const level = log.entries ? score(log.entries) : null;
  const { goal } = day;
  const schedule = normalizeHabitData(habitStored);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      {/* The h1 below names the page; the navbar title is left empty, as on the Overview. */}
      <SetPageTitle title="" />
      <h1 className="sr-only">Dashboard</h1>

      {/* Motivation leads the page. Its own boundary, so a slow quote does not hold the rest back. */}
      <Suspense fallback={<MotivationQuoteSkeleton />}>
        <MotivationQuote />
      </Suspense>

      <DashboardNotices
        denied={denied}
        mustChangePassword={Boolean(account?.mustChangePassword)}
        announcement={announcement?.markdown ?? null}
      />
      {!aiProfile?.modelName && (
        <p className="text-sm">
          AI is not set up, so AI features will not work. <Link href="/settings/ai" className={LINK}>Set up AI</Link>
        </p>
      )}

      {/* Level strip: level and progress on one line, the goal beside it, then the area levels as chips. */}
      <section aria-labelledby="v2-level" className={`${CARD} space-y-3`}>
        <h2 id="v2-level" className="sr-only">Your level</h2>
        {level === null ? (
          <p role="alert" className="text-sm text-destructive">Your level could not be loaded. Nothing was changed.</p>
        ) : (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <p className="text-2xl font-bold tabular-nums">Level {level.level}</p>
            <div className="min-w-[10rem] flex-1 space-y-1">
              <Progress value={(level.into / level.needed) * 100} aria-label={`Progress to level ${level.level + 1}`} />
              <p className="text-xs text-muted-foreground tabular-nums">
                {level.into} of {level.needed} XP to level {level.level + 1}
              </p>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
          <div className="min-w-0">
            {goal === null && <span role="alert" className="text-destructive">Your goal could not be loaded.</span>}
            {goal?.value ? (
              <p className="break-words">
                <span className="text-muted-foreground">Goal: </span>
                <span className="font-medium">{goal.value.goal}</span>{" "}
                <Link href="/start" className={LINK}>Change</Link>
              </p>
            ) : (
              goal !== null && <Link href="/start" className={LINK}>Set my goal</Link>
            )}
          </div>
          {level && (
            <ul className="flex flex-wrap gap-1.5" aria-label="Level by area">
              {AREAS.map((area) => (
                <li key={area} className="rounded-full border border-border px-2.5 py-0.5 text-xs tabular-nums">
                  <span className="text-muted-foreground">{AREA_LABELS[area]}</span>{" "}
                  <span className="font-semibold">{level.areaLevels[area]}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Today: a promise, the next few tasks and the schedule. One row on desktop. */}
      <section aria-label="Today" className="grid items-start gap-4 md:grid-cols-3">
        <RandomPromiseCard open={promises.open} doneCount={promises.doneCount} today={today} />
        <PendingTasksSection items={tasks.items.slice(0, 3)} openCount={tasks.openCount} today={today} />
        <DailyScheduleCard data={schedule} today={scheduleDateKey(now)} />
      </section>

      {skills === null ? (
        <p role="alert" className="rounded-xl border border-destructive/40 p-4 text-sm">Your skills could not be loaded. Nothing was changed.</p>
      ) : (
        <V2SkillsPanel skills={skills} log={log.entries} today={today} />
      )}

      {/* Apps: the same catalogue as before. Each category opens its own page. */}
      <section aria-labelledby="v2-apps" className="space-y-3">
        <h2 id="v2-apps" className="text-lg font-semibold">Apps</h2>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {catalogue.categories.map((category) => (
            <li key={category.title} className="min-w-0">
              <Link
                href={categoryHref(category.title)}
                className="group flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 outline-none hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="truncate font-semibold group-hover:text-primary">{category.title}</span>
                <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{category.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
