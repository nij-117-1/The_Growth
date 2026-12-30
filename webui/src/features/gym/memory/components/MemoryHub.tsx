// Adopted design (design-lab, 2026-12-30). Differs on purpose: one "Next up" drill with a single Start button
// above the full list, so the first step is one tap on desktop and phone. Levels and results stay in the cards.
/** The Memory Gym front page: one suggested drill to start, then one card per exercise with level and last result. */
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ACTIVITIES, EXERCISES, type Activity } from "../lib/exercises";
import { describeStanding, type Standing } from "../lib/levels";
import { suggestDrill } from "../lib/next";

export function MemoryHub({ standing }: { standing: Record<Activity, Standing> }) {
  const next = suggestDrill(standing, ACTIVITIES);
  const nextInfo = EXERCISES[next];
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Memory Drills</h1>
        <p className="text-sm text-muted-foreground">
          Learn one technique, study, hide, then recall by typing. New here? Start with Words.
        </p>
        <p className="text-xs text-muted-foreground">Your levels and palaces are shared across all your skills. They train technique, not subject content.</p>
      </header>

      <section aria-labelledby="memory-next-up" className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h2 id="memory-next-up" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Next up
          </h2>
          <p className="font-semibold">{nextInfo.title}</p>
          <p className="text-sm text-muted-foreground">
            {describeStanding(standing[next])}. {nextInfo.blurb}
          </p>
        </div>
        <Link href={nextInfo.href} className={cn(buttonVariants(), "h-11 w-full shrink-0 sm:w-auto")}>
          Start {nextInfo.title}
        </Link>
      </section>

      <section aria-labelledby="memory-all-drills" className="space-y-3">
        <h2 id="memory-all-drills" className="font-semibold">
          All drills
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ACTIVITIES.map((activity) => {
            const exercise = EXERCISES[activity];
            return (
              <li key={activity} className="min-w-0">
                <Link href={exercise.href} className="flex h-full min-h-11 flex-col gap-2 rounded-xl border bg-card p-4 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">
                  <span className="flex items-center justify-between gap-2 font-semibold">
                    {exercise.title}
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </span>
                  <span className="text-sm text-muted-foreground">{exercise.blurb}</span>
                  <span className="mt-auto text-xs text-muted-foreground">{describeStanding(standing[activity])}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-xs text-muted-foreground">These train specific memory techniques. They do not measure intelligence.</p>
        <Link href="/gym/progress" className="inline-flex min-h-11 items-center underline underline-offset-4">
          My progress
        </Link>
      </footer>
    </div>
  );
}
