// src/features/growth/components/WeekStrip.tsx
/** The last seven days as one row: what was finished each day, so progress is visible at a glance. */
import { describeParts, type WeekDay, type WeekStrip as Strip } from "../lib/week-strip";

const WEEKDAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const DAY_OF_MONTH = new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: "UTC" });

const EXAMPLE = [
  { day: "Mon", text: "2 habits, 1 task" },
  { day: "Tue", text: "practice" },
  { day: "Wed", text: "3 tasks" },
];

/** Day keys are plain dates, so format them in UTC to avoid a shift by the viewer's zone. */
function Cell({ item, isToday }: { item: WeekDay; isToday: boolean }) {
  const date = new Date(`${item.day}T00:00:00Z`);
  const detail = describeParts(item.parts);
  const spoken = item.total === 0 ? "nothing finished" : `${item.total} finished: ${detail}`;
  return (
    <li
      className={`flex min-w-0 flex-col items-center gap-0.5 rounded-xl border p-2 text-center sm:p-3 ${
        item.total > 0 ? "border-primary/40 bg-primary/5" : "border-border bg-card"
      } ${isToday ? "ring-2 ring-ring" : ""}`}
    >
      <span className="text-xs text-muted-foreground" aria-hidden="true">
        {WEEKDAY.format(date)}
      </span>
      <span className="text-xs text-muted-foreground" aria-hidden="true">
        {DAY_OF_MONTH.format(date)}
      </span>
      <span className="text-xl font-bold tabular-nums sm:text-2xl" aria-hidden="true">
        {item.total}
      </span>
      <span className="hidden text-xs text-muted-foreground sm:block" aria-hidden="true">
        {item.total > 0 ? detail : ""}
      </span>
      <span className="sr-only">
        {WEEKDAY.format(date)} {DAY_OF_MONTH.format(date)}
        {isToday ? ", today" : ""}: {spoken}
      </span>
    </li>
  );
}

export function WeekStrip({ strip }: { strip: Strip }) {
  const todayKey = strip.days[strip.days.length - 1]?.day;
  const empty = strip.total === 0;

  return (
    <section aria-labelledby="growth-week" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="growth-week" className="text-lg font-semibold">
          This week
        </h2>
        <p className="text-sm text-muted-foreground">
          {empty ? "Nothing finished yet in the last 7 days" : `${strip.total} finished on ${strip.activeDays} of 7 days`}
        </p>
      </div>

      <ol aria-label="Finished each day, last 7 days" className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {strip.days.map((item) => (
          <Cell key={item.day} item={item} isToday={item.day === todayKey} />
        ))}
      </ol>

      {!empty && (
        <ul className="space-y-1 text-sm sm:hidden" aria-label="What was finished, by day">
          {strip.days
            .filter((item) => item.total > 0)
            .map((item) => {
              const date = new Date(`${item.day}T00:00:00Z`);
              return (
                <li key={item.day} className="break-words">
                  <span className="font-medium">
                    {WEEKDAY.format(date)} {DAY_OF_MONTH.format(date)}:
                  </span>{" "}
                  {describeParts(item.parts)}
                </li>
              );
            })}
        </ul>
      )}

      {strip.unreadable.length > 0 && (
        <p className="text-xs text-muted-foreground">Could not load: {strip.unreadable.join(", ")}. Those counts may be low.</p>
      )}

      {empty && (
        <div className="rounded-xl border border-dashed border-border p-4 text-sm">
          <p className="text-muted-foreground">Tick a habit, finish a task or log a practice session and that day fills in here.</p>
          <p className="mt-3 font-medium">Example, not your data</p>
          <ul className="mt-1 space-y-0.5 text-muted-foreground">
            {EXAMPLE.map((line) => (
              <li key={line.day}>
                {line.day}: {line.text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
