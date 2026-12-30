/**
 * The missed details as a hunt: each card gives only the kind of detail. The learner looks again, reveals it,
 * then says whether they can see it. Marks are saved with the result.
 */
"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import { tallySecondLook } from "../../lib/training";
import type { MissedDetail, SecondLookMark } from "../../types";

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 } as const;

const MARKS = [
  { value: "seen", label: "I see it now", icon: Eye },
  { value: "not_seen", label: "I can't find it", icon: EyeOff },
] as const;

interface SecondLookProps {
  items: MissedDetail[];
  potentialScore: number;
  marks?: Record<string, SecondLookMark>;
  onMark?: (index: number, mark: SecondLookMark) => void;
}

export function SecondLook({ items, potentialScore, marks, onMark }: SecondLookProps) {
  const [shown, setShown] = useState<number[]>([]);
  const ordered = items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => PRIORITY_ORDER[a.item.scenario_priority] - PRIORITY_ORDER[b.item.scenario_priority]);
  const tally = tallySecondLook(marks, items.length);
  const isOpen = (index: number) => shown.includes(index) || marks?.[index] !== undefined;
  const allOpen = items.every((_, index) => isOpen(index));

  return (
    <section className="space-y-2" aria-labelledby="obs-missed-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="obs-missed-heading" className="text-base font-semibold">
          Second look: {items.length} {items.length === 1 ? "detail" : "details"} you missed
        </h2>
        {!allOpen ? (
          <Button type="button" variant="ghost" className="min-h-11 sm:min-h-8" onClick={() => setShown(items.map((_, index) => index))}>
            Reveal all
          </Button>
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground">
        {items.length === 0
          ? "The reveal found nothing you missed."
          : `Look at the picture again before you reveal each one. Noticing them all could be worth ${potentialScore}/10.`}
      </p>
      {items.length > 0 ? (
        <p role="status" className="text-sm font-medium tabular-nums">
          {tally.checked === 0
            ? "None checked yet."
            : `${tally.checked} of ${items.length} checked, ${tally.seen} visible once you knew where to look.`}
        </p>
      ) : null}
      <ol className="space-y-2">
        {ordered.map(({ item, index }, position) => (
          <li key={index} className="space-y-2 rounded-lg border border-border bg-card p-3">
            <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">Detail {position + 1}</span>
              <span className={cn("capitalize", item.scenario_priority === "high" && "font-semibold text-destructive")}>
                {item.scenario_priority} priority
              </span>
              <span>· Clue: {item.category}</span>
            </p>
            {isOpen(index) ? (
              <>
                <MarkdownContent content={item.detail} listen={false} layout="prose" size="compact" className="text-sm font-medium" />
                <MarkdownContent content={item.significance} listen={false} layout="prose" size="compact" className="text-sm text-muted-foreground" />
                {onMark ? (
                  <div role="group" aria-label={`Detail ${position + 1}: did you find it?`} className="flex flex-wrap gap-2">
                    {MARKS.map(({ value, label, icon: Icon }) => (
                      <Button
                        key={value}
                        type="button"
                        variant={marks?.[index] === value ? "default" : "outline"}
                        aria-pressed={marks?.[index] === value}
                        className="min-h-11 flex-1 gap-1.5 sm:min-h-8 sm:flex-none"
                        onClick={() => onMark(index, value)}
                      >
                        <Icon className="h-4 w-4" aria-hidden />
                        {label}
                      </Button>
                    ))}
                  </div>
                ) : null}
              </>
            ) : (
              <Button type="button" variant="outline" className="min-h-11 w-full sm:min-h-8" onClick={() => setShown((open) => [...open, index])}>
                Reveal detail {position + 1}
              </Button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
