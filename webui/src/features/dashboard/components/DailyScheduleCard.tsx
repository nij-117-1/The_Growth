// src/features/dashboard/components/DailyScheduleCard.tsx
/**
 * Dashboard card: today's Daily Schedule items in time order, how many are done, and a link to
 * the full schedule. Server component. The data is loaded by the dashboard page for the signed-in user.
 */
import Link from "next/link";
import { ArrowRight, Check, CalendarClock, Circle } from "lucide-react";
import { activeHabits, formatTime, isDone, isScheduled, sortByTime } from "@/features/tools/daily-schedule/lib/habits";
import type { HabitData } from "@/features/tools/daily-schedule/types";

interface DailyScheduleCardProps {
  data: HabitData;
  /** Today as a date key, from the Daily Schedule's own dates module. */
  today: string;
}

/** Phones show fewer rows, to keep the dashboard short. */
const ROWS = 3;

export function DailyScheduleCard({ data, today }: DailyScheduleCardProps) {
  const due = sortByTime(activeHabits(data.habits).filter((habit) => isScheduled(habit, today)));
  const doneCount = due.filter((habit) => isDone(data, habit, today)).length;
  const shown = due.slice(0, ROWS);
  const hidden = due.length - shown.length;

  return (
    <section aria-labelledby="daily-schedule-heading" className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="daily-schedule-heading" className="flex items-center gap-2 text-lg font-semibold">
          <CalendarClock className="size-5 text-primary" aria-hidden="true" />
          Daily schedule
          {due.length > 0 && <span className="text-sm font-normal text-muted-foreground">({doneCount} of {due.length} done)</span>}
        </h2>
        <Link
          href="/tasks/daily-schedule"
          className="inline-flex min-h-11 items-center gap-1 rounded-md text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring max-sm:min-w-11 max-sm:shrink-0 max-sm:justify-end sm:min-h-8 sm:pointer-coarse:min-h-11"
        >
          <span>
            Open<span className="max-sm:sr-only"> schedule</span>
          </span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {due.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing is scheduled today. Add a recurring task, for example “Read 10 pages at 7:00”, and it shows here.
        </p>
      ) : (
        <ul className="space-y-2">
          {shown.map((habit) => {
            const done = isDone(data, habit, today);
            return (
              <li key={habit.id} className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border/70 px-3 py-2">
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  {done ? (
                    <Check className="size-4 shrink-0 text-primary" aria-label="Done" role="img" />
                  ) : (
                    <Circle className="size-4 shrink-0 text-muted-foreground" aria-label="To do" role="img" />
                  )}
                  <span className={done ? "min-w-0 break-words text-sm text-muted-foreground line-through" : "min-w-0 break-words text-sm font-medium"}>
                    {habit.link ? (
                      <Link href={habit.link} className="underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                        {habit.name}
                      </Link>
                    ) : (
                      habit.name
                    )}
                  </span>
                </span>
                {habit.time && <span className="shrink-0 text-xs text-muted-foreground">{formatTime(habit.time)}</span>}
              </li>
            );
          })}
        </ul>
      )}

      {hidden > 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          and {hidden} more in{" "}
          <Link href="/tasks/daily-schedule" className="font-medium text-primary underline-offset-4 hover:underline">
            Daily schedule
          </Link>
        </p>
      )}
    </section>
  );
}
