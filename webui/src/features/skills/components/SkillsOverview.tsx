import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ALL_LADDERS } from "../ladders";
import { summarizeLadder } from "../lib/progress";
import { SKILL_GROUPS, type SkillsProgress } from "../types";

const card = "rounded-xl border border-border bg-card p-4";

export function SkillsOverview({ progress, today }: { progress: SkillsProgress; today: string }) {
  const rows = ALL_LADDERS.map((ladder) => ({ ladder, ...summarizeLadder(ladder, progress[ladder.id], today) }));
  // One thing to do today: something due for a refresh, else the ladder used most recently.
  const due = rows.find((row) => row.due.length);
  const recent = rows.filter((row) => row.started && row.next).sort((a, b) => (b.lastDay ?? "").localeCompare(a.lastDay ?? ""))[0];
  const pick = due ? { row: due, step: due.due[0], why: "Due for a refresh" } : recent?.next ? { row: recent, step: recent.next, why: "Your next step" } : null;

  return (
    <div className="space-y-8">
      <section className={card} aria-label="Today">
        {pick ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs text-muted-foreground">{pick.why} · {pick.row.ladder.title}</p>
              <h2 className="text-lg font-semibold">{pick.step.title}</h2>
            </div>
            <Button asChild className="h-11">
              <Link href={`/skills/${pick.row.ladder.id}`}>Open <ArrowRight className="size-4" aria-hidden="true" /></Link>
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Pick any skill below. A short start check shows where to begin.</p>
        )}
      </section>

      {SKILL_GROUPS.map((group) => {
        const inGroup = rows.filter((row) => row.ladder.group === group.id);
        if (!inGroup.length) return null;
        return (
          <section key={group.id} className="space-y-3">
            <h2 className="text-base font-semibold">{group.title}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {inGroup.map(({ ladder, done, total, started }) => (
                <li key={ladder.id}>
                  <Link href={`/skills/${ladder.id}`} className={`${card} flex h-full flex-col gap-2 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring`}>
                    <span className="font-medium">{ladder.title}</span>
                    <span className="text-sm text-muted-foreground">{ladder.blurb}</span>
                    <span className="mt-auto pt-1 text-xs text-muted-foreground">{started ? `${done} of ${total} steps` : "Not started"}</span>
                    <progress className="h-1.5 w-full accent-primary" value={done} max={total} aria-label={`${ladder.title}: ${done} of ${total} steps`} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
