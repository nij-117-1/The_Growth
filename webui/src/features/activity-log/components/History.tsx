import Link from "next/link";
import { cn } from "@/lib/utils";
import type { calendar } from "../lib/entries";
import { AREA_LABELS, AREAS, SOURCE_LABELS, type ActivityEntry, type Area, type SourceId } from "../types";

export function Calendar({ days }: { days: ReturnType<typeof calendar> }) {
  const active = days.filter((item) => item.count > 0).length;
  return (
    <section aria-labelledby="log-calendar" className="rounded-xl border border-border bg-card p-4">
      <h2 id="log-calendar" className="font-semibold">
        Last 12 weeks
      </h2>
      <p className="mb-3 text-sm text-muted-foreground">Active on {active} days. Darker means more.</p>
      <div className="overflow-x-auto">
        <ol className="grid w-max grid-flow-col grid-rows-7 gap-1">
          {days.map(({ day, count }) => (
            <li
              key={day}
              title={`${day}: ${count}`}
              className={cn("size-4 rounded-sm", count === 0 ? "bg-muted" : count < 3 ? "bg-primary/35" : count < 6 ? "bg-primary/65" : "bg-primary")}
            >
              <span className="sr-only">
                {day}: {count} completed
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export interface Filter {
  source: SourceId | null;
  area: Area | null;
}

function href({ source, area }: Filter) {
  const query = new URLSearchParams({ ...(source && { source }), ...(area && { area }) }).toString();
  return query ? `/organise/log?${query}` : "/organise/log";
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

/** `entries` are already filtered, newest first. */
export function Timeline({ entries, filter }: { entries: ActivityEntry[]; filter: Filter }) {
  return (
    <section aria-labelledby="log-timeline" className="space-y-3">
      <h2 id="log-timeline" className="text-lg font-semibold">
        Timeline
      </h2>
      <Chips label="Apps" selected={filter.source} options={Object.entries(SOURCE_LABELS)} link={(value) => href({ ...filter, source: value as SourceId | null })} />
      <Chips label="Areas" selected={filter.area} options={AREAS.map((area) => [area, AREA_LABELS[area]])} link={(value) => href({ ...filter, area: value as Area | null })} />
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing matches these filters.</p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card px-4">
          {entries.slice(0, SHOWN).map((entry) => (
            <li key={entry.key} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2">
              <span className="min-w-0 break-words font-medium">{entry.label}</span>
              <span className="text-sm text-muted-foreground">
                {[
                  entry.day,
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
      )}
      {entries.length > SHOWN && <p className="text-sm text-muted-foreground">Showing the newest {SHOWN} of {entries.length}.</p>}
    </section>
  );
}
