import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { activePath } from "@/features/path/lib/paths";
import { readPaths, readScores } from "@/features/path/lib/store";
import { Scoreboard } from "@/features/path/scores/components/Scoreboard";
import { scoresForPath } from "@/features/path/scores/lib/scope";
import { PACKS } from "@/features/path/types";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Scoreboard | My Path" };

export default async function ScoresPage() {
  const { username } = await validateIdentity();
  const path = activePath(await readPaths(username));
  const doc = path ? await readScores(username) : null;
  const scoped = path && doc ? scoresForPath(doc, path.id) : null;

  return (
    <>
      <SetPageTitle title="" />
      <div className="mx-auto w-full max-w-6xl space-y-4">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Scoreboard</h1>
          {path ? (
            // The purpose line sits behind the info button once a path is chosen. The start screen shows it in full.
            <details className="group">
              <summary
                aria-label="About Scoreboard"
                className="inline-flex size-11 cursor-pointer list-none items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:size-9 [&::-webkit-details-marker]:hidden"
              >
                <Info className="size-4" aria-hidden />
              </summary>
              <p className="max-w-3xl text-sm break-words text-muted-foreground">The numbers that matter for: {path.goal}</p>
            </details>
          ) : (
            <p className="text-sm break-words text-muted-foreground">Track the numbers that matter for your goal.</p>
          )}
        </header>
        {path && scoped ? (
          <>
            <Scoreboard
              key={path.id}
              pathId={path.id}
              pack={path.pack}
              metrics={scoped.metrics}
              scores={scoped.scores}
              today={dateKey(new Date())}
            />
            <p className="text-sm text-muted-foreground">{PACKS[path.pack].safety}</p>
          </>
        ) : (
          // Adopted design (design-lab, 2026-12-30). Differs on purpose: the empty state shows three steps and a labelled example of a filled measure, so the person sees what the page will hold before making a path.
          <section className="space-y-4 rounded-xl border border-border bg-card p-6">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold">First, choose where you are heading</h2>
              <p className="text-muted-foreground">
                Make a path, such as “Run 800 m at national level”. Then this page keeps your results and shows your personal best.
              </p>
            </div>
            <ol className="grid gap-2 text-sm sm:grid-cols-3">
              <li className="rounded-lg border border-border p-3">
                <span className="font-medium">1. Name your goal</span>
                <span className="block text-muted-foreground">Make a path from a starter template.</span>
              </li>
              <li className="rounded-lg border border-border p-3">
                <span className="font-medium">2. Pick a number</span>
                <span className="block text-muted-foreground">Race time, lifts, or practice hours.</span>
              </li>
              <li className="rounded-lg border border-border p-3">
                <span className="font-medium">3. Add results</span>
                <span className="block text-muted-foreground">See your best and your trend.</span>
              </li>
            </ol>
            <div className="space-y-1 rounded-lg bg-muted p-3">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Example only, not your data</p>
              <p className="font-medium">Race time · 800 m</p>
              <p className="text-sm text-muted-foreground">Personal best 2:05.4 · Latest 2:06.4 · Target 2:00</p>
            </div>
            <Link href="/path/map" className={cn(buttonVariants(), "min-h-11")}>
              Make my path
            </Link>
          </section>
        )}
      </div>
    </>
  );
}
