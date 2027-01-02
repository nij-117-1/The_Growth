// src/features/practice/testing-portal/components/quiz/QuestionSelector.tsx
/**
 * The question selector for the "one by one" view. It sits above the question and starts closed: a
 * button shows "Question n of N" and a progress bar. Opening it shows numbered chips, each with the
 * question's state (unanswered, answered, correct, wrong). Back and Next are on the question card.
 */
"use client";

import { useId, useState } from "react";
import { ChevronDown, ListOrdered } from "lucide-react";
import { cn } from "@/lib/utils";

export type StepStatus = "unanswered" | "answered" | "graded" | "correct" | "wrong";

interface QuestionSelectorProps {
  index: number;
  total: number;
  /** One status per question, used to colour the chips. */
  statuses: StepStatus[];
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

export function QuestionSelector({ index, total, statuses, onJump }: QuestionSelectorProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const progress = total > 0 ? ((index + 1) / total) * 100 : 0;

  return (
    <nav aria-label="Question navigation" className="space-y-2">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium outline-none transition-colors hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50 lg:h-9"
        >
          <ListOrdered className="h-4 w-4 text-muted-foreground" aria-hidden />
          <span aria-live="polite">
            Question {index + 1} of {total}
          </span>
          <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform motion-reduce:transition-none", open && "rotate-180")} aria-hidden />
          <span className="sr-only">{open ? "Hide the question list" : "Show the question list"}</span>
        </button>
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

      {open && total > 1 && (
        <ol id={listId} className="flex flex-wrap gap-2 rounded-lg border border-border bg-card p-2">
          {statuses.map((status, position) => (
            <li key={position}>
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
    </nav>
  );
}
