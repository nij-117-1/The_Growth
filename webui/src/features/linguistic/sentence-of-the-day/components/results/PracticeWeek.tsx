// src/features/linguistic/sentence-of-the-day/components/results/PracticeWeek.tsx
/**
 * The last seven days as a strip: a check where a sentence was said from memory, a dot where a
 * sentence was only given, and a dashed ring for a day with none. The copy never counts misses,
 * so a quiet day does not read as a failure.
 */
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SentenceResponse } from "../../types";
import { practiceWeek } from "../../lib/progress";

// The day of the month: single weekday letters repeat (T, S) and cannot tell the days apart.
const DAY_LABEL = new Intl.DateTimeFormat(undefined, { day: "numeric", timeZone: "UTC" });
const DAY_NAME = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });

interface PracticeWeekProps {
  history: SentenceResponse[];
  /** The learner's calendar date. Renders nothing until it is known (it is empty on the server). */
  today: string;
}

export function PracticeWeek({ history, today }: PracticeWeekProps) {
  const week = practiceWeek(history, today);
  if (week.days.length === 0) return null;

  return (
    <section aria-labelledby="practice-week-title" className="space-y-3 rounded-lg border bg-card p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="practice-week-title" className="text-sm font-semibold">
          Last 7 days
        </h2>
        <p className="text-xs text-muted-foreground">
          Said from memory on {week.practisedCount} of 7
        </p>
      </div>
      <ol className="grid grid-cols-7 gap-1 sm:gap-2" aria-label="The last 7 days, oldest first">
        {week.days.map((day) => {
          const when = DAY_NAME.format(new Date(`${day.date}T00:00:00Z`));
          const status = day.practised ? "said from memory" : day.seen ? "sentence given" : "no sentence";
          return (
            <li key={day.date} className="flex flex-col items-center gap-1">
              <span aria-hidden className="text-xs text-muted-foreground">
                {DAY_LABEL.format(new Date(`${day.date}T00:00:00Z`))}
              </span>
              <span
                role="img"
                aria-label={`${when}: ${status}`}
                className={cn(
                  "flex size-9 items-center justify-center rounded-full border sm:size-10",
                  day.practised && "border-primary bg-primary/15 text-primary",
                  !day.practised && day.seen && "border-primary/50 bg-primary/5",
                  !day.practised && !day.seen && "border-dashed border-border text-muted-foreground"
                )}
              >
                {day.practised ? (
                  <Check className="size-4" aria-hidden />
                ) : day.seen ? (
                  <span className="size-2 rounded-full bg-primary/60" aria-hidden />
                ) : null}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-muted-foreground">
        A check means you said the sentence from memory. A dot means you had one that day.
      </p>
    </section>
  );
}
