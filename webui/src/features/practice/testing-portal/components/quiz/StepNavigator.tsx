// src/features/practice/testing-portal/components/quiz/StepNavigator.tsx
/**
 * Thumb-friendly step control for the "one by one" quiz view: a progress bar,
 * a scrollable row of numbered question chips (answered / correct / wrong
 * state) and large Previous / Next buttons. Sticks to the bottom of the quiz
 * so it stays reachable while a long question scrolls.
 */
"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type StepStatus = "unanswered" | "correct" | "wrong";

interface StepNavigatorProps {
  index: number;
  total: number;
  /** One status per question, used to colour the chips. */
  statuses: StepStatus[];
  onPrevious: () => void;
  onNext: () => void;
  onJump: (index: number) => void;
}

const STATUS_STYLE: Record<StepStatus, string> = {
  unanswered: "border-border text-muted-foreground",
  correct: "border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  wrong: "border-red-500/60 bg-red-500/10 text-red-700 dark:text-red-400",
};

export function StepNavigator({ index, total, statuses, onPrevious, onNext, onJump }: StepNavigatorProps) {
  const isFirst = index === 0;
  const isLast = index === total - 1;
  const progress = total > 0 ? ((index + 1) / total) * 100 : 0;

  return (
    <nav
      aria-label="Question navigation"
      className="lg:sticky lg:bottom-0 z-10 order-last space-y-2 rounded-lg border border-border bg-card/95 p-2 shadow-sm backdrop-blur"
    >
      <div className="flex items-center gap-3 px-1">
        <p className="shrink-0 text-xs font-medium text-muted-foreground" aria-live="polite">
          Question {index + 1} of {total}
        </p>
        <div
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={index + 1}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full bg-primary transition-all motion-reduce:transition-none" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {total > 1 && (
        <ol className="flex gap-2 overflow-x-auto pb-1">
          {statuses.map((status, position) => (
            <li key={position} className="shrink-0">
              <button
                type="button"
                onClick={() => onJump(position)}
                aria-label={`Question ${position + 1}${status === "unanswered" ? "" : status === "correct" ? ", correct" : ", wrong"}`}
                aria-current={position === index ? "step" : undefined}
                className={cn(
                  "flex size-11 items-center justify-center rounded-lg border text-sm font-semibold tabular-nums outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 sm:size-9",
                  STATUS_STYLE[status],
                  position === index && "ring-2 ring-primary"
                )}
              >
                {position + 1}
              </button>
            </li>
          ))}
        </ol>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" className="h-11" onClick={onPrevious} disabled={isFirst} aria-label="Previous question">
          <ChevronLeft className="h-4 w-4" />
          <span className="max-sm:sr-only">Previous</span>
        </Button>
        <Button type="button" className="h-11" onClick={onNext} disabled={isLast} aria-label="Next question">
          <span className="max-sm:sr-only">Next</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  );
}
