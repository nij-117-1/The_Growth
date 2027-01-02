// Adopted design (design-lab, 2026-12-30). Differs on purpose: the exercises sit beside the "Try it this week" list on wide screens (one column below xl and on phones, exercises first); the try list puts ideas still waiting for a result first and shows a banner that jumps to it; the empty try list offers example ideas to tap; "My progress" is in the page header, not a loose link at the bottom.
/** The Create page. Same cards as AppHub, but two sub-apps open their own screen. */
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { APP_INFO, exercisesFor } from "../../catalog";
import { splitTries, type Try } from "../lib/tries";
import { Tries } from "./Tries";

const OWN_SCREENS: Record<string, string> = {
  "create-idea-gym": "/create/idea-gym",
  "create-mixer": "/create/mixer",
};

export function CreateHub({ tries }: { tries: Try[] }) {
  const info = APP_INFO.create;
  const waiting = splitTries(tries).waiting.length;
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      {/* The frame owns the page title, so this header is the intro line and the progress link only. */}
      <header className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:pb-5">
        <p className="max-w-2xl text-sm text-muted-foreground">{`${info.tagline} Pick one below. Rough ideas are welcome.`}</p>
        <Link href="/gym/progress" className={cn(buttonVariants({ variant: "outline" }), "h-11 w-full sm:h-9 sm:w-auto sm:shrink-0")}>
          My progress
        </Link>
      </header>

      {waiting > 0 && (
        <p className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
          <a href="#create-tries" className="font-medium underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {waiting === 1 ? "One idea is waiting for a result" : `${waiting} ideas are waiting for a result`}: tell us what happened
          </a>
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-start">
        <section aria-labelledby="create-exercises" className="min-w-0 space-y-3">
          <h2 id="create-exercises" className="font-semibold">Exercises</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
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
        </section>

        <Tries tries={tries} />
      </div>
    </div>
  );
}
