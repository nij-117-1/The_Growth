/**
 * My skills on Dashboard v2, read from the v3.2 layout (skills/<id>/index.json). Each skill opens
 * its own page. Server component.
 */
import Link from "next/link";
import { Target } from "lucide-react";
import { STATE_LABEL } from "@/features/skill-workspace/lib/skill-status";
import { skillRows } from "@/features/skill-workspace/lib/skill-overview";
import type { ActivityEntry } from "@/features/activity-log/types";
import type { SkillIndex } from "@/features/user-data/lib/skill-index";
import { cn } from "@/lib/utils";
import { AddSkillForm } from "./AddSkillForm";
import { KIND_LABEL } from "../lib/labels";

const STATE_CLASS: Record<string, string> = {
  new: "border-border text-muted-foreground",
  active: "border-primary/40 bg-primary/10 text-primary",
  resting: "border-border text-foreground",
  idle: "border-border text-muted-foreground",
};

export function V2SkillsPanel({ skills, log, today }: { skills: SkillIndex[]; log: ActivityEntry[] | null; today: string }) {
  const archived = skills.filter((skill) => skill.archived);
  // Work is tagged with the skill's id, so no older-entry fallback applies here (legacyId null).
  const rows = skillRows(
    skills.filter((skill) => !skill.archived).map((skill) => ({ id: skill.id, name: skill.name, kind: skill.kind, profile: { goal: null } })),
    log,
    null,
    today,
  );
  const activeCount = new Map(skills.map((skill) => [skill.id, skill.subskills.filter((item) => !item.archived).length]));

  return (
    <section aria-labelledby="v2-skills" className="space-y-3">
      <h2 id="v2-skills" className="flex items-center gap-2 text-lg font-semibold">
        <Target className="size-5 text-muted-foreground" aria-hidden="true" />
        My skills
      </h2>

      {log === null && (
        <p role="alert" className="rounded-xl border border-destructive/40 p-3 text-sm">
          The activity log could not be read, so levels are unknown. Your skills are still listed.
        </p>
      )}

      {rows.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-dashed border-border p-4">
          <p className="text-sm text-muted-foreground">No skills yet. Add one, for example Python or Thai boxing.</p>
          <AddSkillForm />
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {rows.map((row) => {
              const state = row.status?.state ?? null;
              return (
                <li key={row.id} className="min-w-0">
                  <Link
                    href={`/dashboardv2/skills/${row.id}`}
                    className="group flex h-full min-h-11 flex-col gap-2 rounded-xl border border-border bg-card p-4 outline-none hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="min-w-0">
                        <span className="block truncate font-semibold group-hover:text-primary">{row.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {KIND_LABEL[row.kind as keyof typeof KIND_LABEL] ?? "Skill"} · {activeCount.get(row.id) ?? 0} subskills
                        </span>
                      </span>
                      {state && (
                        <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium", STATE_CLASS[state])}>
                          {STATE_LABEL[state]}
                        </span>
                      )}
                    </span>
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {row.status ? `Level ${row.level} · ${row.xp} XP · ${row.status.week} this week` : "Level unknown"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <details className="rounded-xl border border-border p-4">
            <summary className="min-h-11 cursor-pointer list-none rounded-md text-sm font-medium text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              Add a skill
            </summary>
            <div className="mt-3">
              <AddSkillForm />
            </div>
          </details>
        </>
      )}
      {archived.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
          Archived:
          {archived.map((skill) => (
            <Link key={skill.id} href={`/dashboardv2/skills/${skill.id}`} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground lg:min-h-9">
              {skill.name}
            </Link>
          ))}
        </p>
      )}
    </section>
  );
}
