// src/features/practice/visual-feedback/components/TrendPanel.tsx
/** Ratings over time per criterion for one skill. Shown only with 2 or more critiques of it. */
"use client";

import { useState } from "react";
import { TrendingUp } from "lucide-react";
import { ratingsOverTime, skillsWithTrend } from "../lib/stats";
import type { VisualFeedbackEntry } from "../types";

export function TrendPanel({ entries }: { entries: VisualFeedbackEntry[] }) {
  const skills = skillsWithTrend(entries);
  const [picked, setPicked] = useState<string | null>(null);
  if (skills.length === 0) return null;
  const skill = skills.find((s) => s.skill === picked)?.skill ?? skills[0].skill;
  const series = ratingsOverTime(entries, skill);

  return (
    <section aria-labelledby="vf-trend-title" className="space-y-3 rounded-lg border border-border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="vf-trend-title" className="flex items-center gap-2 text-sm font-semibold">
          <TrendingUp className="h-4 w-4 text-primary" aria-hidden />
          Ratings over time
        </h2>
        {skills.length > 1 && (
          <select
            aria-label="Skill to show"
            value={skill}
            onChange={(event) => setPicked(event.target.value)}
            className="h-11 max-w-full rounded-md border border-input bg-background px-2 text-base lg:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:h-8"
          >
            {skills.map((s) => (
              <option key={s.skill} value={s.skill}>
                {s.skill} ({s.count})
              </option>
            ))}
          </select>
        )}
      </div>
      <ul className="space-y-2">
        {series.map((item) => {
          const first = item.ratings[0];
          const last = item.ratings[item.ratings.length - 1];
          const change = last - first;
          const word = change > 0 ? `up ${change}` : change < 0 ? `down ${-change}` : "no change";
          return (
            <li key={item.key} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">{item.label}</span>
                <span className="text-xs text-muted-foreground">
                  <span className="sr-only">Oldest to newest: </span>
                  {item.ratings.join(" → ")} ({word})
                </span>
              </div>
              <div className="flex h-6 items-end gap-1" aria-hidden>
                {item.ratings.map((rating, index) => (
                  <div
                    key={index}
                    className="min-w-1.5 max-w-6 flex-1 rounded-sm bg-primary/70"
                    style={{ height: `${(rating / 5) * 100}%` }}
                  />
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">Oldest to newest, 1 to 5. AI ratings from photos vary, so read the direction, not single points.</p>
    </section>
  );
}
