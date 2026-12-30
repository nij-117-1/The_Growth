"use client";

import { cn } from "@/lib/utils";
import type { NightBar } from "../lib/sleep-view";

/** Full height is 10 hours. Each bar is one morning; the dashed line is the goal. Every bar also has text for screen readers. */
const FULL_HOURS = 10;

export function SleepStrip({ bars, need }: { bars: NightBar[]; need: number }) {
  return (
    <div className="space-y-1">
      <div className="relative">
        <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-primary" style={{ bottom: `${(need / FULL_HOURS) * 100}%` }} aria-hidden="true" />
        <ol aria-label="Hours slept each morning, last 28 days" className="flex h-32 items-end gap-0.5 sm:gap-1">
          {bars.map((bar) => (
            <li key={bar.date} className="flex h-full min-w-0 flex-1 items-end">
              <span
                aria-hidden="true"
                className={cn("block w-full rounded-t", bar.hours === null ? "h-1 bg-muted" : bar.hours >= need ? "bg-primary" : "bg-muted-foreground")}
                style={bar.hours === null ? undefined : { height: `${Math.min(100, (bar.hours / FULL_HOURS) * 100)}%` }}
              />
              <span className="sr-only">{`${bar.date}: ${bar.hours === null ? "no night logged" : `${bar.hours} hours`}`}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>28 mornings ago</span>
        <span>Today</span>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
        <li className="flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-sm bg-primary" aria-hidden="true" />{`${need} hours or more`}</li>
        <li className="flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-sm bg-muted-foreground" aria-hidden="true" />Under your goal</li>
        <li className="flex items-center gap-1.5"><span className="inline-block h-1 w-2.5 rounded-sm bg-muted" aria-hidden="true" />No night logged</li>
      </ul>
    </div>
  );
}
