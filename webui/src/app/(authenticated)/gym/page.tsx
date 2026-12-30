import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP_INFO, EXERCISES } from "@/features/gym/catalog";
import { GoalFinder } from "@/features/gym/journey/components/GoalFinder";
import { TodayPick } from "@/features/gym/journey/components/TodayPick";
import { WeekStrip } from "@/features/gym/journey/components/WeekStrip";
import { rankExercises } from "@/features/gym/journey/lib/pick";
import { daysPractised, weekDays } from "@/features/gym/journey/lib/progress";
import { readProfile } from "@/features/gym/journey/lib/store";
import { readAttempts } from "@/features/gym/lib/store";
import { practiceDay } from "@/features/gym/practice/lib/session";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { GYM_APPS } from "@/features/gym/types";
import { BROWSER_TOOLS, STUDIOS, studioForField } from "@/features/gym/studio/studios";
import { DRILLS, type DrillId } from "@/features/gym/think/lib/drills";
import { ACTIVITIES, EXERCISES as MEMORY } from "@/features/gym/memory/lib/exercises";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Today | Mind Gym" };

// Adopted design (design-lab, 2026-12-30). Differs on purpose: one solid primary action (today's pick), the daily session moved to a quiet row below, the goal form closed for new people, and a visible week strip instead of a count sentence.
export default async function GymPage() {
  const { username } = await validateIdentity();
  const today = dateKey(new Date());
  const [attempts, profile, log] = await Promise.all([
    readAttempts(username).catch((error) => {
      console.error("[gym] Could not read attempts:", error);
      return null;
    }),
    // undefined: could not read. null: never answered.
    readProfile(username).catch((error) => {
      console.error("[gym] Could not read the goals:", error);
      return undefined;
    }),
    readPracticeLog(username).catch((error) => {
      console.error("[gym] Could not read the practice log:", error);
      return [];
    }),
  ]);
  const history = (attempts ?? []).map(({ exerciseId, app, createdAt }) => ({ exerciseId, app, day: dateKey(new Date(createdAt)) }));
  const drills = BROWSER_TOOLS.map((tool) => ({
    id: `tool-${tool.slug}`,
    app: "studio" as const,
    title: tool.title,
    blurb: tool.blurb,
    minutes: 5,
    craft: tool.studio,
    href: `/create/studio/${tool.slug}`,
  }));
  const exercises = EXERCISES.map((exercise) => ({
    ...exercise,
    craft: STUDIOS.find((studio) => exercise.id.startsWith(`studio-${studio.slug}-`))?.slug,
    href: `/gym/x/${exercise.id}`,
  }));
  // A saved drill result counts as having done that drill.
  const drillOf: Record<string, string> = { ear: "ear-trainer", rhythm: "rhythm-trainer", colour: "colour-trainer", figure: "figure-timer", record: "recorder" };
  const drilled = log
    .filter((entry) => entry.kind === "studio")
    .map((entry) => ({ exerciseId: `tool-${drillOf[entry.activity.split(".")[0]]}`, app: "studio" as const, day: practiceDay(entry) }));
  // Think drills, memory rounds, maths and focus can be today's pick too.
  const topics: Partial<Record<DrillId, "maths" | "focus">> = { numbers: "maths", "focus-memory": "focus" };
  const mind = [
    ...(Object.keys(DRILLS) as DrillId[]).map((id) => ({
      id: `drill-think-${id}`, app: "think" as const, topic: topics[id], title: DRILLS[id].title, blurb: DRILLS[id].blurb, minutes: 5, href: DRILLS[id].href,
    })),
    ...ACTIVITIES.map((id) => ({
      id: `drill-memory-${id}`, app: "think" as const, topic: "memory" as const, title: `Memory: ${MEMORY[id].title}`, blurb: MEMORY[id].blurb, minutes: 5, href: MEMORY[id].href,
    })),
    { id: "drill-maths", app: "think" as const, topic: "maths" as const, title: "Maths practice", blurb: "One topic, typed answers, worked steps.", minutes: 5, href: "/think/maths" },
    { id: "drill-focus", app: "think" as const, topic: "focus" as const, title: "Focus session", blurb: "One task, a timer, and a short look back.", minutes: 10, href: "/think/focus-session" },
  ];
  const mindDone = log.flatMap((entry) => {
    const id = entry.activity.startsWith("set:")
      ? `drill-think-${entry.activity.slice(4)}`
      : entry.kind === "memory"
        ? `drill-memory-${entry.activity}`
        : entry.activity.startsWith("maths:")
          ? "drill-maths"
          : entry.activity === "focus-session" ? "drill-focus" : null;
    return id ? [{ exerciseId: id, app: "think" as const, day: practiceDay(entry) }] : [];
  });
  const picks = rankExercises([...exercises, ...drills, ...mind], {
    today,
    goals: profile?.goals ?? [],
    minutes: profile?.minutes ?? null,
    history: [...history, ...drilled, ...mindDone],
    craft: studioForField(profile?.field ?? ""),
  }).map(({ id, app, title, blurb, minutes, href }) => ({ id, app, title, blurb, minutes, href }));
  // Drills, memory rounds and check-ins count as practice too.
  const practised = [...history, ...log.map((entry) => ({ day: practiceDay(entry) }))];
  const days = daysPractised(practised, weekDays(today));

  return (
    <>
      <SetPageTitle title="" />
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Today</h1>
          <p className="text-sm text-muted-foreground">One short session to train your mind.</p>
        </header>

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0 space-y-3">
            <TodayPick
              key={`${profile?.goals.join()}:${profile?.minutes}`}
              picks={picks}
              doneToday={practised.some((item) => item.day === today)}
            />
            {attempts === null ? (
              <p role="alert" className="text-sm text-destructive">Your saved work could not be loaded, so this pick ignores it.</p>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground" role="status">
                  {practised.length === 0
                    ? "New here? Just press Start. You cannot get it wrong."
                    : `You practised on ${days} ${days === 1 ? "day" : "days"} this week.`}
                </p>
                <WeekStrip days={weekDays(today)} done={new Set(practised.map((item) => item.day))} />
                <p className="text-sm text-muted-foreground">
                  <Link href="/gym/progress" className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-4 sm:min-h-6">
                    My progress
                  </Link>
                  {attempts.length > 0 && (
                    <>
                      {" · "}
                      <Link href="/gym/work" className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-4 sm:min-h-6">
                        See my work
                      </Link>
                    </>
                  )}
                </p>
              </div>
            )}
          </div>
          {profile === undefined ? (
            <p role="alert" className="rounded-xl border bg-card p-4 text-sm">Your goals could not be loaded. Reload to try again.</p>
          ) : (
            <GoalFinder profile={profile} />
          )}
        </div>

        <section aria-labelledby="gym-session" className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 id="gym-session" className="font-semibold">Daily brain session</h2>
            <p className="text-sm text-muted-foreground">Review, memory and thinking. About 15 minutes, when you have the time.</p>
          </div>
          <Button asChild variant="outline" className="h-11 shrink-0">
            <Link href="/think/session">Open session</Link>
          </Button>
        </section>

        <section aria-labelledby="gym-areas" className="space-y-3">
          <h2 id="gym-areas" className="text-lg font-semibold">Or choose an area</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {GYM_APPS.map((app) => (
              <li key={app} className="min-w-0">
                <Link
                  href={APP_INFO[app].href}
                  className="flex h-full flex-col gap-2 rounded-xl border bg-card p-4 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex items-center justify-between gap-2 font-semibold">
                    {APP_INFO[app].title}
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </span>
                  <span className="text-sm text-muted-foreground">{APP_INFO[app].tagline}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
