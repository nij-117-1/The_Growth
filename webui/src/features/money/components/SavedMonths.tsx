/** Every saved month with what was left, so progress is visible. Choosing one opens that sheet. */
import { CalendarDays } from "lucide-react";
import { EmptyState } from "@/features/common/components/states";
import { monthLabel, type MonthSummary } from "../lib/budget";

export function SavedMonths({ months, current, onOpen }: { months: MonthSummary[]; current: string; onOpen: (month: string) => void }) {
  return (
    <section aria-labelledby="saved-months-heading" className="space-y-2">
      <h2 id="saved-months-heading" className="text-sm font-semibold">
        Saved months {months.length > 0 && <span className="font-normal text-muted-foreground">({months.length})</span>}
      </h2>
      {months.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No saved months yet">
          Save a month and it appears here with what was left. For example, pay 1200 and rent 500 leaves 700.
        </EmptyState>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {months.map((item) => (
            <li key={item.month}>
              <button
                type="button"
                aria-current={item.month === current ? "true" : undefined}
                onClick={() => onOpen(item.month)}
                className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-[current=true]:bg-muted aria-[current=true]:font-semibold"
              >
                <span className="min-w-0 truncate">{monthLabel(item.month)}</span>
                <span className={item.left < 0 ? "shrink-0 tabular-nums text-destructive" : "shrink-0 tabular-nums text-muted-foreground"}>
                  <span className="sr-only">left </span>
                  {item.left}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
