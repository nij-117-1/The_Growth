/**
 * Phone navigation for the quizzes (below md), where one question is shown at a time: a numbered
 * button per question, with its state, and the helper that brings a question into view.
 */
"use client";

import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type QuestionState = "open" | "answered" | "correct" | "wrong";

const STATE_LABELS: Record<QuestionState, string> = {
  open: "not answered",
  answered: "answered",
  correct: "correct",
  wrong: "not correct",
};

/** Scroll margin that keeps the target below the fixed navbar. */
export const PHONE_SCROLL_MARGIN = "max-md:scroll-mt-[var(--sticky-top,var(--navbar-height,4rem))]";

/** Phones only: scrolls to the element once the new question is on screen. */
export function showOnPhone(getElement: () => Element | null | undefined, block: ScrollLogicalPosition = "start") {
  if (!window.matchMedia("(max-width: 767.98px)").matches) return;
  window.requestAnimationFrame(() => getElement()?.scrollIntoView({ block }));
}

interface QuizNavProps {
  states: QuestionState[];
  /** The question on screen, or null when all of them are listed. */
  current: number | null;
  onSelect: (index: number) => void;
}

export function QuizNav({ states, current, onSelect }: QuizNavProps) {
  return (
    <nav aria-label="Questions" className="md:hidden">
      <ol className="flex flex-wrap gap-2">
        {states.map((state, index) => (
          <li key={index}>
            <button
              type="button"
              onClick={() => onSelect(index)}
              aria-current={current === index ? "step" : undefined}
              aria-label={`Question ${index + 1}, ${STATE_LABELS[state]}`}
              className={cn(
                "flex size-11 flex-col items-center justify-center rounded-lg border border-border text-sm font-medium tabular-nums",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                state === "answered" && "bg-primary/10",
                state === "correct" && "border-success/50 bg-success/10",
                state === "wrong" && "border-destructive/50 bg-destructive/10",
                current === index && "border-primary ring-2 ring-primary",
              )}
            >
              {index + 1}
              {state === "correct" && <Check className="size-3 text-success" aria-hidden />}
              {state === "wrong" && <X className="size-3 text-destructive" aria-hidden />}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
