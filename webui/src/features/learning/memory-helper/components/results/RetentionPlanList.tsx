// src/features/learning/memory-helper/components/results/RetentionPlanList.tsx
/**
 * The retention plan as a vertical timeline: one numbered step per review, headed
 * by its time ("Day 3") and followed by the task to do then.
 */
import type { RetentionStep } from "../../types";

export function RetentionPlanList({ steps }: { steps: RetentionStep[] }) {
  if (steps.length === 0) return null;

  return (
    <ol aria-label="Retention plan steps" className="space-y-0">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        return (
          <li key={index} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                aria-hidden
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
              >
                {index + 1}
              </span>
              {!isLast && <span aria-hidden className="my-1 w-px flex-1 bg-border" />}
            </div>
            <div className={isLast ? "min-w-0 space-y-1 pt-0.5" : "min-w-0 space-y-1 pb-5 pt-0.5"}>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">{step.when}</p>
              <p className="break-words text-sm leading-relaxed text-foreground/90">{step.task}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
