// src/features/learning/memory-helper/components/results/RetentionPlanList.tsx
/**
 * The retention plan as a vertical timeline: one numbered step per review, headed
 * by its time ("Day 3") and followed by the task to do then. Each step has a
 * done checkbox when `onToggle` is given.
 */
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import type { RetentionStep } from "../../types";

interface RetentionPlanListProps {
  steps: RetentionStep[];
  /** Indexes of steps marked done. */
  completed?: ReadonlySet<number>;
  /** Called with the step index when its checkbox changes. Omit for a read-only list. */
  onToggle?: (index: number) => void;
}

export function RetentionPlanList({ steps, completed, onToggle }: RetentionPlanListProps) {
  if (steps.length === 0) return null;

  return (
    <ol aria-label="Retention plan steps" className="space-y-0">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const isDone = completed?.has(index) ?? false;
        return (
          <li key={index} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                aria-hidden
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  isDone ? "bg-emerald-600 text-white" : "bg-primary text-primary-foreground",
                )}
              >
                {index + 1}
              </span>
              {!isLast && <span aria-hidden className="my-1 w-px flex-1 bg-border" />}
            </div>
            <div className={cn("min-w-0 flex-1 space-y-1 pt-0.5", !isLast && "pb-5")}>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">{step.when}</p>
              <div
                className={cn(
                  "min-w-0 break-words text-sm leading-relaxed",
                  isDone ? "text-muted-foreground line-through" : "text-foreground/90",
                )}
              >
                <MarkdownContent content={step.task} listen={false} />
              </div>
              {onToggle && (
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm text-muted-foreground md:min-h-0">
                  <input
                    type="checkbox"
                    checked={isDone}
                    onChange={() => onToggle(index)}
                    className="h-4 w-4 cursor-pointer accent-emerald-600 max-md:size-5"
                  />
                  <span>Mark as done</span>
                </label>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
