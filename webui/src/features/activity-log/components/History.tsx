import Link from "next/link";
import { cn } from "@/lib/utils";
import { parseDateKey } from "../../tools/tasks/lib/dates";
import { groupByDay, type calendar } from "../lib/entries";
import { AREA_LABELS, AREAS, SOURCE_LABELS, type ActivityEntry, type Area, type SourceId } from "../types";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the timeline is grouped by day with the date in each
// heading (not on every row), the calendar cells are larger with a legend, and the filters are kept in one place
// per row so a phone shows the list sooner.

/** Colour step for a day: 0 = none, then darker for more. Theme tokens only. */
const shade = (count: number) => (count === 0 ? "bg-muted" : count < 3 ? "bg-primary/35" : count < 6 ? "bg-primary/65" : "bg-primary");

export function Calendar({ days }: { days: ReturnType<typeof calendar> }) {
  const active = days.filter((item) => item.count > 0).length;
  return (
    <section aria-labelledby="log-calendar" className="rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="log-calendar" className="font-semibold">
          Last 12 weeks
        </h2>
        <p className="text-sm text-muted-foreground">Active on {active} of {days.length} days</p>
      </div>
      <div className="overflow-x-auto">
        <ol className="grid w-max grid-flow-col grid-rows-7 gap-1">
          {days.map(({ day, count }) => (
            <li key={day} title={`${day}: ${count}`} className={cn("size-4 rounded-sm sm:size-5", shade(count))}>
              <span className="sr-only">
                {day}: {count} completed
              </span>
            </li>
          ))}
        </ol>
      </div>
      <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <span>Fewer</span>
        {[0, 1, 3, 6].map((count) => (
          <span key={count} aria-hidden="true" className={cn("size-3 rounded-sm", shade(count))} />
        ))}
        <span>More</span>
      </p>
    </section>
  );
}

export interface Filter {
  source: SourceId | null;
  area: Area | null;
}

function href({ source, area }: Filter) {
  const query = new URLSearchParams({ ...(source && { source }), ...(area && { area }) }).toString();
  return query ? `/personal/log?${query}` : "/personal/log";
}

function Chips({ label, options, selected, link }: { label: string; options: [string, string][]; selected: string | null; link: (value: string | null) => string }) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-1">
      {[["", `All ${label.toLowerCase()}`], ...options].map(([value, text]) => {
        const current = (selected ?? "") === value;
        return (
          <Link
            key={value}
            href={link(value || null)}
            scroll={false}
            aria-current={current ? "true" : undefined}
            className={cn(
              "flex min-h-11 items-center rounded-full border px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8",
              current ? "border-primary bg-primary/10 font-medium" : "border-border text-muted-foreground",
            )}
          >
            {text}
          </Link>
        );
      })}
    </nav>
  );
}

const SHOWN = 100;

/** "Tue 29 Dec": the heading for one day in the timeline. */
const dayTitle = (day: string) => parseDateKey(day).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

/** `entries` are already filtered, newest first. */
export function Timeline({ entries, filter }: { entries: ActivityEntry[]; filter: Filter }) {
  const groups = groupByDay(entries.slice(0, SHOWN));
  const filtered = Boolean(filter.source || filter.area);
  return (
    <section aria-labelledby="log-timeline" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="log-timeline" className="text-lg font-semibold">
          Timeline
        </h2>
        <p className="text-sm text-muted-foreground">Newest first</p>
      </div>
      <Chips label="Apps" selected={filter.source} options={Object.entries(SOURCE_LABELS)} link={(value) => href({ ...filter, source: value as SourceId | null })} />
      <Chips label="Areas" selected={filter.area} options={AREAS.map((area) => [area, AREA_LABELS[area]])} link={(value) => href({ ...filter, area: value as Area | null })} />
      {entries.length === 0 ? (
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Nothing matches these filters.</p>
          {filtered && (
            <Link
              href="/personal/log"
              scroll={false}
              className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Clear filters
            </Link>
          )}
        </div>
      ) : (
        <div className="grid items-start gap-3 lg:grid-cols-2">
          {groups.map(({ day, entries: dayEntries }) => (
            <section key={day} aria-labelledby={`log-day-${day}`} className="rounded-xl border border-border bg-card">
              <h3 id={`log-day-${day}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border px-4 py-2 text-sm font-semibold">
                <time dateTime={day}>{dayTitle(day)}</time>
                <span className="font-normal text-muted-foreground">{dayEntries.length} completed</span>
              </h3>
              <ul className="divide-y divide-border px-4">
                {dayEntries.map((entry) => (
                  <li key={entry.key} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2">
                    <span className="min-w-0 break-words font-medium">{entry.label}</span>
                    <span className="text-sm text-muted-foreground">
                      {[
                        SOURCE_LABELS[entry.source],
                        AREA_LABELS[entry.area],
                        entry.minutes !== undefined && `${entry.minutes} min`,
                        entry.correct !== undefined && entry.total !== undefined && `${entry.correct} of ${entry.total}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {entries.length > SHOWN && <p className="text-sm text-muted-foreground">Showing the newest {SHOWN} of {entries.length}.</p>}
    </section>
  );
}
