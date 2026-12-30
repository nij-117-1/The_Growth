// src/features/practice/visual-feedback/components/SkillLoop.tsx
/** Your skills at a glance: latest average, change since the last attempt, and a one-tap retake. */
"use client";

import { RotateCw } from "lucide-react";
import { skillProgress, type SkillProgress } from "../lib/loop";
import type { VisualFeedbackEntry } from "../types";

interface SkillLoopProps {
  entries: VisualFeedbackEntry[];
  /** The skill name currently in the form, so its card shows as selected. */
  activeSkill: string;
  busy: boolean;
  onRetake: (card: SkillProgress) => void;
}

function changeWord(change: number | null): string {
  if (change === null) return "first attempt";
  if (change > 0) return `up ${change.toFixed(1)} since last time`;
  if (change < 0) return `down ${(-change).toFixed(1)} since last time`;
  return "same as last time";
}

export function SkillLoop({ entries, activeSkill, busy, onRetake }: SkillLoopProps) {
  const cards = skillProgress(entries);
  if (cards.length === 0) return null;
  return (
    <section aria-labelledby="vf-loop-title" className="space-y-2">
      <h2 id="vf-loop-title" className="text-sm font-medium">
        Practise again
      </h2>
      <ul className="space-y-2">
        {cards.map((card) => {
          const selected = card.skill.trim().toLowerCase() === activeSkill.trim().toLowerCase();
          return (
            <li key={card.skill}>
              <div
                className={`flex items-center gap-3 rounded-lg border p-2 ${selected ? "border-primary bg-primary/5" : "border-border bg-card"}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{card.skill}</p>
                  <p className="text-xs text-muted-foreground">
                    {card.latestAverage !== null ? `${card.latestAverage.toFixed(1)}/5` : "Not rated"} · {changeWord(card.change)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onRetake(card)}
                  aria-label={`Retake: ${card.skill}`}
                  aria-pressed={selected}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:bg-primary/10 disabled:opacity-60 lg:min-h-8 lg:text-xs"
                >
                  <RotateCw className="size-4 lg:size-3.5" aria-hidden />
                  Retake
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
