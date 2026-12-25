import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP_INFO, EXERCISES } from "@/features/gym/catalog";
import { GoalFinder } from "@/features/gym/journey/components/GoalFinder";
import { TodayPick } from "@/features/gym/journey/components/TodayPick";
import { rankExercises } from "@/features/gym/journey/lib/pick";
import { daysPractised, weekDays } from "@/features/gym/journey/lib/progress";
import { readProfile } from "@/features/gym/journey/lib/store";
import { readAttempts } from "@/features/gym/lib/store";
import { practiceDay } from "@/features/gym/practice/lib/session";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { GYM_APPS } from "@/features/gym/types";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Today | Mind Gym" };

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
  const picks = rankExercises(EXERCISES, {
    today,
    goals: profile?.goals ?? [],
    minutes: profile?.minutes ?? null,
    history,
  }).map(({ id, app, title, blurb, minutes }) => ({ id, app, title, blurb, minutes }));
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

        <section aria-labelledby="gym-session" className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="gym-session" className="text-lg font-semibold">Daily brain session</h2>
            <p className="text-sm text-muted-foreground">Review, memory and thinking. About 15 minutes.</p>
          </div>
          <Button asChild className="h-11">
            <Link href="/gym/session">Open session</Link>
          </Button>
        </section>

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
              <p className="text-sm text-muted-foreground">
                {practised.length === 0 ? "New here? Just press Start. You cannot get it wrong." : `Days practised this week: ${days}.`}{" "}
                {attempts.length > 0 && (
                  <Link href="/gym/work" className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-4 sm:min-h-6">
                    See my work
                  </Link>
                )}
              </p>
            )}
          </div>
          {profile === undefined ? (
            <p role="alert" className="rounded-xl border bg-card p-4 text-sm">Your goals could not be loaded. Reload to try again.</p>
          ) : (
            <GoalFinder profile={profile} />
          )}
        </div>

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
