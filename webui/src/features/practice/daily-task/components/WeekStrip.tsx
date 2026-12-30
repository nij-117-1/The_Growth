/** The last seven days as a strip: done, skipped, to do, or no task. Status is shown by icon and text, not colour alone. */
import { Check, Circle, Minus } from "lucide-react";
import { doneCount, type DayStatus, type WeekDay } from "../lib/week";
import { cardClass } from "./shared";

const LABEL: Record<DayStatus, string> = { done: "done", skipped: "skipped", open: "to do", none: "no task" };

const TILE: Record<DayStatus, string> = {
  done: "border-primary/50 bg-primary/15 text-foreground",
  skipped: "border-border bg-muted text-muted-foreground",
  open: "border-dashed border-primary text-foreground",
  none: "border-border text-muted-foreground",
};

function Mark({ status }: { status: DayStatus }) {
  if (status === "done") return <Check className="size-4" aria-hidden />;
  if (status === "skipped") return <Minus className="size-4" aria-hidden />;
  if (status === "open") return <Circle className="size-3.5" aria-hidden />;
  return <span className="size-4" aria-hidden />;
}

export function WeekStrip({ days, today }: { days: WeekDay[]; today: string }) {
  return (
    <section aria-labelledby="week-title" className={`${cardClass} space-y-3`}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="week-title" className="font-semibold">
          Last 7 days
        </h2>
        <p className="text-sm text-muted-foreground">{doneCount(days)} of 7 done</p>
      </div>
      <ol className="grid grid-cols-7 gap-1.5" aria-label="Last 7 days, oldest first">
        {days.map((day) => (
          <li
            key={day.date}
            aria-current={day.date === today ? "date" : undefined}
            className={`flex flex-col items-center gap-1 rounded-lg border px-0.5 py-2 ${TILE[day.status]} ${day.date === today ? "ring-2 ring-ring/50" : ""}`}
          >
            <span className="text-xs text-muted-foreground">{day.weekday}</span>
            <span className="text-sm font-medium tabular-nums">{Number(day.date.slice(8))}</span>
            <Mark status={day.status} />
            <span className="sr-only">
              {day.weekday} {day.date}: {LABEL[day.status]}
              {day.date === today ? ", today" : ""}
            </span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted-foreground">
        Check: done. Dash: skipped. Circle: to do. Counted from your last 5 tasks, so an older day can show as no task.
      </p>
    </section>
  );
}
