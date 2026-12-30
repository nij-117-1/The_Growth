"use client";
/** Today's three music steps from the 4-week starter path. */
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PASS, WEEKS, currentWeek, todaySteps } from "../lib/ladder";
import { useResults, type History } from "./results";

export function TodayMusic({ history }: { history: History }) {
  const results = useResults(history);
  const index = currentWeek(results.rows);
  const finished = index === WEEKS.length;
  const week = WEEKS[Math.min(index, WEEKS.length - 1)];
  const steps = todaySteps(results.rows, week, results.today);
  const next = steps.find((step) => !step.done);

  return (
    <section aria-labelledby="today-music" className="grid gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:p-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="space-y-2">
        <h2 id="today-music" className="text-lg font-semibold">Today, about 10 minutes</h2>
        <ol className="space-y-1 text-sm">
          {WEEKS.map((item, i) => (
            <li key={item.title} aria-current={i === index ? "step" : undefined} className={i === index ? "font-semibold" : "text-muted-foreground"}>
              {i < index ? "✓ " : ""}Week {i + 1}: {item.title}
            </li>
          ))}
        </ol>
        <p className="text-xs text-muted-foreground">
          {finished
            ? "You finished the path. Keep these three warm, or choose your own tool below."
            : `To move on: ${PASS.earPercent}% over ${PASS.earAnswers} ear answers and ${PASS.rhythmPercent}% over ${PASS.rhythmRounds} rhythm rounds. A week may take longer than seven days.`}
        </p>
        {results.unread && <p role="alert" className="text-sm text-destructive">Your history could not be loaded, so this shows week 1.</p>}
      </div>
      <div className="space-y-2">
        <ul className="space-y-2">
          {steps.map((step) => (
            <li key={step.title} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3">
              <span className="min-w-0 flex-1 basis-48">
                <span className="flex items-center gap-1 font-medium">
                  {step.done && <Check className="size-4" aria-hidden="true" />}
                  {step.title}
                  {step.done && <span className="sr-only">, done</span>}
                </span>
                <span className="block text-sm text-muted-foreground">{step.detail}</span>
              </span>
              <span className="flex shrink-0 gap-2">
                <Button asChild variant={step === next ? "default" : "outline"} className="h-11 sm:h-11">
                  <Link href={step.href} aria-label={`Open ${step.title}`}>
                    Open
                  </Link>
                </Button>
                {step.title === "Sing or play" && !step.done && (
                  <Button variant="ghost" className="h-11 sm:h-11" onClick={() => results.save({ activity: "record", correct: 0, total: 0 })}>
                    I did it
                  </Button>
                )}
              </span>
            </li>
          ))}
        </ul>
        {!next && <p role="status" className="text-sm font-medium">All three done. That is enough for today.</p>}
        {results.failed && <p role="alert" className="text-sm text-destructive">That was not saved. Try again.</p>}
      </div>
    </section>
  );
}
