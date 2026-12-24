// src/features/promise-land/components/DueStrip.tsx
/**
 * Shows open goals and promises that are overdue or due today, at the top of the page.
 * Renders nothing when there is nothing due, so it never adds noise.
 */
"use client";

import { Circle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDueDate } from "@/features/tools/tasks/lib/tasks";
import type { DueSummary } from "../lib/promises";
import type { PromiseItem } from "../types";

const SHOW_LIMIT = 5;

interface DueStripProps {
  summary: DueSummary;
  today: string;
  busyId: string | null;
  onComplete: (id: string) => void;
  heading?: string;
  /** Replaces the "and N more below" line, for pages that do not list the rest. */
  footer?: React.ReactNode;
}

export function DueStrip({ summary, today, busyId, onComplete, heading = "Needs attention", footer }: DueStripProps) {
  const total = summary.overdue.length + summary.dueToday.length;
  if (total === 0) return null;

  const visible: PromiseItem[] = [...summary.overdue, ...summary.dueToday].slice(0, SHOW_LIMIT);
  const hidden = total - visible.length;
  const overdueIds = new Set(summary.overdue.map((item) => item.id));

  return (
    <section
      aria-labelledby="due-strip-heading"
      className="space-y-3 rounded-2xl border border-destructive/30 bg-card p-4 sm:p-5"
    >
      <h2 id="due-strip-heading" className="text-base font-semibold">
        {heading} <span className="font-normal text-muted-foreground">({total})</span>
      </h2>
      <ul className="space-y-2">
        {visible.map((item) => {
          const isOverdue = overdueIds.has(item.id);
          return (
            <li key={item.id} className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                className="size-11 shrink-0 sm:size-8"
                disabled={busyId === item.id}
                aria-label={`Mark “${item.text}” as done`}
                onClick={() => onComplete(item.id)}
              >
                <Circle className="text-muted-foreground" aria-hidden="true" />
              </Button>
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-medium">{item.text}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant={isOverdue ? "destructive" : "outline"}>{isOverdue ? "Overdue" : "Due today"}</Badge>
                  <span className={isOverdue ? "font-medium text-destructive" : undefined}>
                    {formatDueDate(item.dueDate ?? today, today)}
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {hidden > 0 && (
        <p className="text-sm text-muted-foreground">
          and {hidden} more{footer ? "." : " in your list below."}
        </p>
      )}
      {footer}
    </section>
  );
}
