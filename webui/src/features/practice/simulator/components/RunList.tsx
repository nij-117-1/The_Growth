"use client";

/** Sessions for the active subject, most recent first. The newest few show; older ones fold away. */
import { cn } from "@/lib/utils";
import type { SimRun } from "../types";

const SHOWN = 3;

interface RunListProps {
  runs: SimRun[];
  disabled: boolean;
  className?: string;
  onOpen: (run: SimRun) => void;
}

export function RunList({ runs, disabled, className, onOpen }: RunListProps) {
  function row(run: SimRun) {
    return (
      <li key={run.id}>
        <button
          type="button"
          onClick={() => onOpen(run)}
          disabled={disabled}
          className="flex min-h-11 w-full flex-col gap-0.5 rounded-md px-2 py-2 text-left text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
        >
          <span className="font-medium break-words">{run.task.title}</span>
          <span className="text-xs text-muted-foreground">
            {run.simulator.name} · <span className="capitalize">{run.difficulty}</span>
          </span>
          <span className="text-xs text-muted-foreground">
            {run.taskDone ? "Task finished" : "In progress"} · {run.tasksPassed} passed · {run.updatedAt.slice(0, 10)}
          </span>
        </button>
      </li>
    );
  }

  const older = runs.slice(SHOWN);
  return (
    <section aria-label="Your sessions" className={cn("rounded-xl border border-border bg-card p-4", className)}>
      <h2 className="text-sm font-semibold">Pick up where you left off</h2>
      <ul className="mt-2 divide-y divide-border">{runs.slice(0, SHOWN).map(row)}</ul>
      {older.length ? (
        <details>
          <summary className="cursor-pointer rounded-md px-2 py-3 text-sm text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring">
            Older sessions ({older.length})
          </summary>
          <ul className="divide-y divide-border">{older.map(row)}</ul>
        </details>
      ) : null}
    </section>
  );
}
