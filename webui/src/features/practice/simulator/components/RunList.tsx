"use client";

/** Sessions for the active subject, grouped by simulator name. Opening one loads it in the workspace. */
import type { SimRun } from "../types";

interface RunListProps {
  runs: SimRun[];
  activeId: string | null;
  onOpen: (run: SimRun) => void;
}

export function RunList({ runs, activeId, onOpen }: RunListProps) {
  return (
    <section aria-label="Sessions" className="rounded-xl border border-border bg-card p-4">
      <h2 className="text-sm font-semibold">Sessions ({runs.length})</h2>
      {runs.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">No sessions yet. Start one from a simulator.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {runs.map((run) => (
            <li key={run.id}>
              <button
                type="button"
                onClick={() => onOpen(run)}
                aria-current={run.id === activeId ? "true" : undefined}
                className="flex min-h-11 w-full flex-col gap-0.5 px-2 py-2 text-left text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="font-medium">{run.simulator.name}</span>
                <span className="truncate text-xs text-muted-foreground">{run.task.title}</span>
                <span className="text-xs text-muted-foreground capitalize">
                  {run.difficulty} · {run.tasksPassed} passed · {run.updatedAt.slice(0, 10)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
