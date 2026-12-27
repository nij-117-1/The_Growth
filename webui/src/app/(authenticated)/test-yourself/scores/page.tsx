import type { Metadata } from "next";
import Link from "next/link";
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
          <p className="text-sm break-words text-muted-foreground">
            {path ? `The numbers that matter for: ${path.goal}` : "Track the numbers that matter for your goal."}
          </p>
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
          <section className="space-y-3 rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">First, choose where you are heading</h2>
            <p className="text-muted-foreground">
              Make a path, such as “Run 800 m at national level”. Then this page keeps your results and shows your personal best.
            </p>
            <Link href="/path/map" className={cn(buttonVariants(), "min-h-11")}>
              Make my path
            </Link>
          </section>
        )}
      </div>
    </>
  );
}
