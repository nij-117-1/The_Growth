/** "Your next step": progress, the next technique to pass, and what to do today. */
import { CheckCircle2, Target } from "lucide-react";
import { nextStep, percentPassed } from "../lib/next-step";
import type { SessionPlan, TechniqueView } from "../types";
import { linkButtonClass } from "./shared";

function todayHint(plan: SessionPlan | null): string {
  if (!plan) return "Make today's session below. It will drill this technique.";
  if (plan.completedAt) return "Today's session is done. Pass a technique only after you can do its self-check.";
  return "Today's session is below. Finish it, then mark a pass only when you can do the self-check.";
}

export function NextStep({ techniques, plan }: { techniques: TechniqueView[]; plan: SessionPlan | null }) {
  const step = nextStep(techniques);
  const percent = percentPassed(step.passed, step.total);

  return (
    <section aria-labelledby="next-step-heading" className="space-y-3 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-primary/10">
          {step.complete ? <CheckCircle2 aria-hidden className="size-5 text-primary" /> : <Target aria-hidden className="size-5 text-primary" />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="next-step-heading" className="text-lg font-semibold">
            {step.complete ? "All techniques passed by self-check" : "Your next step"}
          </h2>
          {step.complete ? (
            <p className="text-sm text-muted-foreground">Keep drilling them. Check your stance with a photo to find what still needs work.</p>
          ) : step.technique ? (
            <>
              <p className="text-base font-medium">{step.technique.name}</p>
              <p className="text-sm">
                <span className="font-medium">Self-check: </span>
                {step.technique.passTest}
              </p>
              <p className="text-sm text-muted-foreground">{todayHint(plan)}</p>
              {!plan?.completedAt ? (
                <a href="#todays-session" className={`${linkButtonClass} mt-1`}>
                  Go to today&apos;s session
                </a>
              ) : null}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Pass the techniques above it to unlock the next one. See the path below.</p>
          )}
        </div>
      </div>

      <div className="space-y-1">
        <div
          role="progressbar"
          aria-label="Techniques passed by self-check"
          aria-valuemin={0}
          aria-valuemax={step.total}
          aria-valuenow={step.passed}
          aria-valuetext={`${step.passed} of ${step.total} passed by self-check`}
          className="h-2 w-full overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full rounded-full bg-primary motion-safe:transition-[width]" style={{ width: `${percent}%` }} />
        </div>
        <p className="text-xs text-muted-foreground tabular-nums">
          {step.passed} of {step.total} passed by self-check
        </p>
      </div>
    </section>
  );
}
