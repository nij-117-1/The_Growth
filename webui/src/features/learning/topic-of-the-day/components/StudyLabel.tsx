// src/features/learning/topic-of-the-day/components/StudyLabel.tsx
/**
 * Small label that marks a topic as today's study item. Shown on the Today list, the area list,
 * and the topic page, so the learner sees the same status everywhere.
 */
import { cn } from "@/lib/utils";

export function StudyLabel({ done }: { done: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        done ? "border-success/60 bg-success/10 text-success" : "border-primary/30 bg-primary/10 text-primary",
      )}
    >
      {done ? "Studied today" : "Study today"}
    </span>
  );
}
