// src/features/practice/testing-portal/components/quiz/StepNavigator.tsx
/**
 * Thumb-friendly step control for the "one by one" view: a progress bar,
 * a scrollable row of numbered question chips and large Previous / Next
 * buttons (one compact row below lg). Chips show each question's state (not started, answered, graded,
 * or correct and wrong for MCQs). Sticks to the bottom of the view so it stays
 * reachable while a long question scrolls.
 */
"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type StepStatus = "unanswered" | "answered" | "graded" | "correct" | "wrong";

interface StepNavigatorProps {
  index: number;
  total: number;
  /** One status per question, used to colour the chips. */
  statuses: StepStatus[];
  onPrevious: () => void;
  onNext: () => void;
  onJump: (index: number) => void;
}

// Surfaces use theme tokens. Text on them keeps 700-level palette colours in light mode (the tokens sit near 4:1 on white).
const STATUS_STYLE: Record<StepStatus, string> = {
  unanswered: "border-border text-muted-foreground",
  answered: "border-primary/50 bg-primary/10 text-primary",
  graded: "border-success/60 bg-success/10 text-success",
  correct: "border-success/60 bg-success/10 text-success",
  wrong: "border-destructive/60 bg-destructive/10 text-destructive",
};

const STATUS_LABEL: Record<StepStatus, string> = {
  unanswered: "",
  answered: ", answered",
  graded: ", graded",
  correct: ", correct",
  wrong: ", wrong",
};

export function StepNavigator({ index, total, statuses, onPrevious, onNext, onJump }: StepNavigatorProps) {
  const isFirst = index === 0;
  const isLast = index === total - 1;
  const progress = total > 0 ? ((index + 1) / total) * 100 : 0;
  const navRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const shownIndex = useRef(index);

  // Below lg, after moving to another question: keep its number visible in the row,
  // and bring the top of its card back if the reader had scrolled past it.
  useEffect(() => {
    if (shownIndex.current === index) return;
    shownIndex.current = index;
    if (!window.matchMedia("(max-width: 1023.98px)").matches) return;
    const list = listRef.current;
    const chip = list?.children[index] as HTMLElement | undefined;
    if (list && chip) {
      const box = list.getBoundingClientRect();
      const item = chip.getBoundingClientRect();
      list.scrollLeft += item.left - box.left - (box.width - item.width) / 2;
    }
    const card = navRef.current?.parentElement?.querySelector<HTMLElement>(':scope > div:not([hidden]) > [data-slot="card"]');
    if (card && card.getBoundingClientRect().top < (parseFloat(getComputedStyle(card).scrollMarginTop) || 0)) {
      card.scrollIntoView({ block: "start" });
    }
  }, [index]);

  return (
    <nav
      ref={navRef}
      aria-label="Question navigation"
      className="sticky bottom-0 z-10 order-last space-y-2 rounded-lg border border-border bg-card/95 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-sm backdrop-blur max-lg:grid max-lg:grid-cols-[auto_minmax(0,1fr)_auto] max-lg:items-center max-lg:gap-2 max-lg:space-y-0"
    >
      <div className="flex items-center gap-3 px-1 max-lg:col-span-3 max-lg:[@media(max-height:500px)]:hidden">
        <p className="shrink-0 text-xs font-medium text-muted-foreground" aria-live="polite">
          Question {index + 1} of {total}
        </p>
        <div
          role="progressbar"
          aria-label="Question progress"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={index + 1}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full bg-primary transition-all motion-reduce:transition-none" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {total > 1 && (
        <ol ref={listRef} className="flex gap-2 overflow-x-auto pb-1 max-lg:col-start-2 max-lg:row-start-2 max-lg:p-0.5 max-lg:[@media(max-height:500px)]:row-start-1">
          {statuses.map((status, position) => (
            <li key={position} className="shrink-0">
              <button
                type="button"
                onClick={() => onJump(position)}
                aria-label={`Question ${position + 1}${STATUS_LABEL[status]}`}
                aria-current={position === index ? "step" : undefined}
                className={cn(
                  "flex size-11 items-center justify-center rounded-lg border text-sm font-semibold tabular-nums outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 lg:size-9",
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

      <div className="grid grid-cols-2 gap-2 max-lg:contents">
        <Button type="button" variant="outline" className="h-11 max-lg:col-start-1 max-lg:row-start-2 max-lg:!size-11 max-lg:px-0 max-lg:[@media(max-height:500px)]:row-start-1" onClick={onPrevious} disabled={isFirst} aria-label="Previous question">
          <ChevronLeft className="h-4 w-4" />
          <span className="max-lg:sr-only">Previous</span>
        </Button>
        <Button type="button" className="h-11 max-lg:col-start-3 max-lg:row-start-2 max-lg:!size-11 max-lg:px-0 max-lg:[@media(max-height:500px)]:row-start-1" onClick={onNext} disabled={isLast} aria-label="Next question">
          <span className="max-lg:sr-only">Next</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  );
}
