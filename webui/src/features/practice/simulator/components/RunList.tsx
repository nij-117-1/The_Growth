"use client";

/** Saved simulations for the active subject. Opening one loads it in the terminal. */
import { ENVIRONMENTS } from "../lib/environments";
import { environmentLabel } from "../lib/prompts";
import type { SimRun } from "../types";

interface RunListProps {
  runs: SimRun[];
  activeId: string | null;
  onOpen: (run: SimRun) => void;
}

export function RunList({ runs, activeId, onOpen }: RunListProps) {
  if (runs.length === 0) return null;
  return (
    <details className="rounded-xl border border-border bg-card p-4">
      <summary className="cursor-pointer text-sm font-medium">Past simulations ({runs.length})</summary>
      <ul className="mt-3 divide-y divide-border">
        {runs.map((run) => (
          <li key={run.id}>
            <button
              type="button"
              onClick={() => onOpen(run)}
              aria-current={run.id === activeId ? "true" : undefined}
              className="flex min-h-11 w-full flex-wrap items-center justify-between gap-2 px-2 py-2 text-left text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="min-w-0">
                <span className="font-medium">{environmentLabel(run.environment, run.customTool) || ENVIRONMENTS[run.environment].label}</span>
                <span className="block truncate text-xs text-muted-foreground">{run.task.title}</span>
              </span>
              <span className="text-xs text-muted-foreground capitalize">
                {run.difficulty} · {run.tasksPassed} passed · {run.updatedAt.slice(0, 10)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
