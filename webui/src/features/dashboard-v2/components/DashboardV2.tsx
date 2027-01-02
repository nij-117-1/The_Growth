/**
 * Dashboard v2 (docs/v3.2/dashboard.md). It is the main dashboard at /dashboard. Desktop first: the level card on top, then Today and My skills side by
 * side, then the apps from the same catalogue. Numbers come from the activity log through score(),
 * and skill rows use the same code as the Overview.
 */
import Link from "next/link";
import { Suspense } from "react";
import { MotivationQuote, MotivationQuoteSkeleton } from "@/features/dashboard/components/MotivationQuote";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { resolveProfile } from "@/features/ai/lib/llm";
import { readActivity } from "@/features/activity-log/lib/store";
import { score } from "@/features/activity-log/lib/xp";
import { AREA_LABELS, AREAS } from "@/features/activity-log/types";
import { readAnnouncement } from "@/features/announcement/store";
import { findUserByUsername } from "@/features/auth/lib/user-store";
import { DashboardNotices } from "@/features/dashboard/components/DashboardNotices";
import { loadCatalogue } from "@/features/dashboard/lib/catalogue";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { categoryHref } from "@/features/navigation/lib/category-nav";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { TodayPanel } from "@/features/today/components/TodayPanel";
import { loadToday } from "@/features/today/lib/data";
import { buildToday } from "@/features/today/lib/today";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { listSkills } from "@/features/user-data/lib/skill-store";
import { V2SkillsPanel } from "./V2SkillsPanel";

const CARD = "rounded-2xl border border-border bg-card p-4 sm:p-5";
const LINK =
  "inline-flex min-h-11 items-center rounded-md font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";

export async function DashboardV2({ denied = false }: { denied?: boolean }) {
  const identity = await validateIdentity();
  const now = new Date();
  const today = dateKey(now);

  // A failed read shows as missing data on the page, not as a broken page.
  const [day, skills, log, account, aiProfile, announcement, catalogue] = await Promise.all([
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
  ]);

  const level = log.entries ? score(log.entries) : null;
  const { items, next } = buildToday(day.signals);
  const { goal } = day;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      {/* The h1 below names the page; the navbar title is left empty, as on the Overview. */}
      <SetPageTitle title="" />
      <h1 className="sr-only">Dashboard</h1>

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

      {/* Level card: level, progress to the next one, the goal, and XP by area. */}
      <section aria-labelledby="v2-level" className={`${CARD} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id="v2-level" className="sr-only">Your level</h2>
          {level === null ? (
            <p role="alert" className="text-sm text-destructive">Your level could not be loaded. Nothing was changed.</p>
          ) : (
            <div className="grid min-w-0 gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-6">
              <p className="text-3xl font-bold tabular-nums">Level {level.level}</p>
              <div className="min-w-0 space-y-1">
                <Progress value={(level.into / level.needed) * 100} aria-label={`Progress to level ${level.level + 1}`} />
                <p className="text-sm text-muted-foreground tabular-nums">
                  {level.into} of {level.needed} XP to level {level.level + 1}
                </p>
              </div>
            </div>
          )}
          <div className="min-w-0 text-sm">
            {goal === null && <span role="alert" className="text-destructive">Your goal could not be loaded.</span>}
            {goal?.value ? (
              <p className="break-words">
                <span className="text-muted-foreground">Goal: </span>
                <span className="font-medium">{goal.value.goal}</span>{" "}
                <Link href="/start" className={LINK}>Change</Link>
              </p>
            ) : (
              goal !== null && (
                <Link href="/start" className={LINK}>Set my goal</Link>
              )
            )}
          </div>
        </div>

        {level && (
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            {AREAS.map((area) => (
              <div key={area} className="rounded-lg border border-border p-2">
                <dt className="truncate text-xs text-muted-foreground">{AREA_LABELS[area]}</dt>
                <dd className="font-semibold tabular-nums">
                  Level {level.areaLevels[area]}
                  <span className="block text-xs font-normal text-muted-foreground">{level.areas[area]} XP</span>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <div>
        <Button asChild className="min-h-11 sm:min-h-9">
          <Link href="/tasks">Tasks</Link>
        </Button>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <TodayPanel items={items} next={next} week={day.week} quest secondary={goal !== null && goal.value === null} />
        {skills === null ? (
          <p role="alert" className="rounded-xl border border-destructive/40 p-4 text-sm">Your skills could not be loaded. Nothing was changed.</p>
        ) : (
          <V2SkillsPanel skills={skills} log={log.entries} today={today} />
        )}
      </div>

      {/* The same motivation card as inside a skill. It has its own boundary, so a slow quote does not hold the page. */}
      <Suspense fallback={<MotivationQuoteSkeleton />}>
        <MotivationQuote />
      </Suspense>

      {/* Apps: the same catalogue as the current dashboard. Each category opens its own page. */}
      <section aria-labelledby="v2-apps" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="v2-apps" className="text-lg font-semibold">Apps</h2>
        </div>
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
