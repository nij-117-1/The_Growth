/** The Create page. Same cards as AppHub, but two sub-apps open their own screen. */
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { APP_INFO, exercisesFor } from "../../catalog";
import type { Try } from "../lib/tries";
import { Tries } from "./Tries";

const OWN_SCREENS: Record<string, string> = {
  "create-idea-gym": "/gym/create/idea-gym",
  "create-mixer": "/gym/create/mixer",
};

export function CreateHub({ tries }: { tries: Try[] }) {
  const info = APP_INFO.create;
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{info.title}</h1>
        <p className="text-sm text-muted-foreground">{info.tagline} Pick anything below. Rough ideas are welcome.</p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {exercisesFor("create").map((exercise) => (
          <li key={exercise.id} className="min-w-0">
            <Link
              href={OWN_SCREENS[exercise.id] ?? `/gym/x/${exercise.id}`}
              className="flex h-full flex-col gap-2 rounded-xl border bg-card p-4 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
            >
              <span className="flex items-center justify-between gap-2 font-semibold">
                {exercise.title}
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </span>
              <span className="text-sm text-muted-foreground">{exercise.blurb}</span>
              <span className="mt-auto flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="size-3" aria-hidden="true" /> about {exercise.minutes} min
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Tries tries={tries} />
      <p className="flex flex-wrap gap-4 text-sm">
        <Link href="/skills/creativity" className="inline-flex min-h-11 items-center underline underline-offset-4">The 4-week creativity path</Link>
        <Link href="/gym/progress" className="inline-flex min-h-11 items-center underline underline-offset-4">My progress</Link>
      </p>
    </div>
  );
}
