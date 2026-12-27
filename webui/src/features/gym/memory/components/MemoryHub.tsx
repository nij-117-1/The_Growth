/** The Memory Gym front page: one card per exercise with level and last result. */
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ACTIVITIES, EXERCISES, type Activity } from "../lib/exercises";
import { describeStanding, type Standing } from "../lib/levels";

export function MemoryHub({ standing }: { standing: Record<Activity, Standing> }) {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Memory Drills</h1>
        <p className="text-sm text-muted-foreground">
          Train memory as a skill: learn a technique, study, then recall by typing. New here? Start with Words.
        </p>
        <p className="text-xs text-muted-foreground">Your levels and palaces are shared across all your skills. They train technique, not subject content.</p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ACTIVITIES.map((activity) => {
          const exercise = EXERCISES[activity];
          return (
            <li key={activity} className="min-w-0">
              <Link href={exercise.href} className="flex h-full flex-col gap-2 rounded-xl border bg-card p-4 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">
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
      <p className="text-xs text-muted-foreground">These train specific memory techniques. They do not measure intelligence.</p>
      <p className="flex flex-wrap gap-4 text-sm">
        <Link href="/gym/progress" className="inline-flex min-h-11 items-center underline underline-offset-4">My progress</Link>
      </p>
    </div>
  );
}
