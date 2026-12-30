/**
 * The Overview's view of every skill: its state (text, not colour alone), last work, this week's
 * count, level and goal. Opening a skill's board happens on the By skill view.
 */
import Link from "next/link";
import { Target } from "lucide-react";
import { STATE_LABEL } from "@/features/skill-workspace/lib/skill-status";
import type { SkillRow } from "@/features/skill-workspace/lib/skill-overview";
import { cn } from "@/lib/utils";

const KIND_LABEL: Record<string, string> = { knowledge: "Knowledge", creative: "Creative", physical: "Physical", mixed: "Mixed" };

const STATE_CLASS: Record<string, string> = {
  new: "border-border text-muted-foreground",
  active: "border-primary/40 bg-primary/10 text-primary",
  resting: "border-border text-foreground",
  idle: "border-border text-muted-foreground",
};

export function SkillStatusPanel({ rows, logFailed }: { rows: SkillRow[]; logFailed: boolean }) {
  return (
    <section aria-labelledby="skills-heading" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="skills-heading" className="flex items-center gap-2 text-lg font-semibold">
          <Target className="size-5 text-muted-foreground" aria-hidden="true" />
          My skills
        </h2>
        <Link href="/dashboard?view=skill" className="text-sm font-medium text-primary underline-offset-4 hover:underline max-sm:inline-flex max-sm:min-h-11 max-sm:items-center">
          Open a skill board
        </Link>
      </div>

      {logFailed && (
        <p role="alert" className="rounded-xl border border-destructive/40 p-3 text-sm">
          The activity log could not be read, so skill status is unknown. Your skills are still listed.
        </p>
      )}

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
          No skills yet.{" "}
          <Link href="/learn" className="font-medium text-primary underline-offset-4 hover:underline">
            Choose a master subject
          </Link>{" "}
          to start one, for example Spanish or Thai boxing.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((row) => {
            const state = row.status?.state ?? null;
            return (
              <li key={row.id} className="min-w-0 rounded-xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold">{row.name}</h3>
                    <p className="text-xs text-muted-foreground">{KIND_LABEL[row.kind] ?? "Skill"}</p>
                  </div>
                  {state && (
                    <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium", STATE_CLASS[state])}>
                      {STATE_LABEL[state]}
                    </span>
                  )}
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">This week</dt>
                    <dd className="font-medium">{row.status ? row.status.week : "–"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Last work</dt>
                    <dd className="font-medium">{row.status?.lastDay ?? "None yet"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Level</dt>
                    <dd className="font-medium">{row.status ? `${row.level} (${row.xp} XP)` : "–"}</dd>
                  </div>
                </dl>
                {row.goal && <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">Goal: {row.goal}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
