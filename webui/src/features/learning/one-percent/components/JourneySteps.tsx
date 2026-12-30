// src/features/learning/one-percent/components/JourneySteps.tsx
/**
 * Four steps for one path, with the done ones ticked and the next thing to do in a sentence.
 * It is the first thing a learner reads on a path, so the next step is never a guess.
 */
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Journey } from "../lib/journey";

export function JourneySteps({ journey }: { journey: Journey }) {
  return (
    <section aria-label="Your progress on this path" className="space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {journey.steps.map((step, index) => (
          <li
            key={step.id}
            aria-current={step.current ? "step" : undefined}
            className={cn(
              "flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-sm",
              step.current ? "bg-primary/10 font-medium" : "text-muted-foreground",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                step.done ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground",
              )}
            >
              {step.done ? <Check className="size-3.5" /> : index + 1}
            </span>
            <span className="min-w-0 leading-snug">
              {step.label}
              {step.done && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        ))}
      </ol>
      <p className="text-sm">
        <span className="font-medium">Next: </span>
        {journey.next}
      </p>
    </section>
  );
}
