// src/features/gym/journey/components/WeekStrip.tsx
/** Monday to Sunday of this week, with the days practised ticked. Text for screen readers, not colour alone. */
import { WEEKDAYS } from "../lib/progress";

export function WeekStrip({ days, done }: { days: readonly string[]; done: ReadonlySet<string> }) {
  return (
    <ul aria-label="This week" className="grid max-w-sm grid-cols-7 gap-1">
      {days.map((day, index) => {
        const practised = done.has(day);
        return (
          <li
            key={day}
            className={`rounded-md border py-2 text-center text-xs ${practised ? "border-primary bg-primary font-semibold text-primary-foreground" : "text-muted-foreground"}`}
          >
            {WEEKDAYS[index]}
            <span aria-hidden="true" className="block">{practised ? "✓" : "·"}</span>
            <span className="sr-only">{practised ? ", practised" : ", no practice"}</span>
          </li>
        );
      })}
    </ul>
  );
}
