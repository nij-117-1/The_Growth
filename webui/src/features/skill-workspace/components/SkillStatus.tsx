"use client";

/**
 * The Status box on a skill board. With levels on it shows the level, the XP to the next one and the XP
 * by area. With levels off it still shows the plain numbers, so the box is never empty.
 */
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { AREAS, AREA_LABELS, type Area } from "@/features/activity-log/types";

/** Plain data from the server. `quest` is null when levels are on but the log could not be read. */
export interface SkillStatusData {
  questOn: boolean;
  quest: { level: number; into: number; needed: number; total: number; areas: Record<Area, number> } | null;
  /** Activity logged for this skill in the last 7 days. Null when the log could not be read. */
  activityWeek: number | null;
  /** The latest progress percent for the goal. Null when none has been recorded. */
  goalPercent: number | null;
}

export function SkillStatus({ data, openTasks }: { data: SkillStatusData; openTasks: number | null }) {
  const { quest } = data;
  const largestArea = quest ? Math.max(0, ...AREAS.map((area) => quest.areas[area])) : 0;
  const numbers: [string, string][] = [
    ["Activity this week", data.activityWeek === null ? "—" : String(data.activityWeek)],
    ["Open tasks", openTasks === null ? "…" : String(openTasks)],
    ["Goal", data.goalPercent === null ? "Not checked" : `${data.goalPercent}%`],
  ];

  return (
    <section aria-labelledby="skill-status" className="space-y-3 rounded-2xl border border-primary/40 bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="skill-status" className="text-sm font-semibold">Status</h2>
        {data.questOn && (
          <Link href="/personal/log" className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Quest log
          </Link>
        )}
      </div>

      {!data.questOn ? (
        <p className="text-sm text-muted-foreground">Levels are off. Turn them on in the quest log to earn XP from this skill&apos;s work.</p>
      ) : quest === null ? (
        <p role="alert" className="text-sm text-destructive">Your level could not be loaded. Nothing was changed.</p>
      ) : (
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-3xl font-bold tabular-nums">Level {quest.level}</p>
            <p className="text-sm text-muted-foreground tabular-nums">{quest.total} XP total</p>
          </div>
          <Progress value={(quest.into / quest.needed) * 100} aria-label={`Progress to level ${quest.level + 1}`} />
          <p className="text-sm text-muted-foreground tabular-nums">
            {quest.into} of {quest.needed} XP to level {quest.level + 1}
          </p>
          {quest.total === 0 && (
            <p className="text-sm text-muted-foreground">No XP yet. Log a practice session for this skill and it earns XP.</p>
          )}
        </div>
      )}

      <dl className="grid grid-cols-3 gap-2 text-sm">
        {numbers.map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-xl border border-border p-2">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="truncate font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      {quest && quest.total > 0 && (
        <details className="group rounded-xl border border-border px-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            XP by area
            <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
          </summary>
          <ul className="space-y-2 pb-3">
            {AREAS.map((area) => (
              <li key={area} className="space-y-1">
                <div className="flex justify-between gap-2 text-xs">
                  <span>{AREA_LABELS[area]}</span>
                  <span className="tabular-nums text-muted-foreground">{quest.areas[area]} XP</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <div className="h-full bg-primary" style={{ width: `${largestArea ? (quest.areas[area] / largestArea) * 100 : 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
