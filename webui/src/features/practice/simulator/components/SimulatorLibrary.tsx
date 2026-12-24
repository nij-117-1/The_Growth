"use client";

/**
 * Your simulators. Active ones can start sessions; turned-off ones keep their sessions and can be
 * switched back on. Built-in simulators are always active and cannot be deleted.
 */
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { TwoTapButton } from "@/features/practice/battleground/components/TwoTapButton";
import { SIMULATOR_DIFFICULTIES, type Simulator, type SimRun, type SimulatorDifficulty } from "../types";

interface SimulatorLibraryProps {
  simulators: Simulator[];
  runs: SimRun[];
  difficulty: SimulatorDifficulty;
  busy: boolean;
  onDifficulty: (value: SimulatorDifficulty) => void;
  onStart: (simulator: Simulator) => void;
  onToggle: (simulator: Simulator) => void;
  onDelete: (simulator: Simulator) => void;
}

export function SimulatorLibrary({
  simulators,
  runs,
  difficulty,
  busy,
  onDifficulty,
  onStart,
  onToggle,
  onDelete,
}: SimulatorLibraryProps) {
  const active = simulators.filter((item) => item.active);
  const inactive = simulators.filter((item) => !item.active);

  function sessionCount(simulator: Simulator): number {
    return runs.filter((run) => run.simulator.id === simulator.id).length;
  }

  function card(simulator: Simulator) {
    const isBuiltin = simulator.source === "builtin";
    return (
      <li key={simulator.id} className="flex flex-col gap-3 rounded-lg border border-border p-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{simulator.name}</h3>
            <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
              {isBuiltin ? "Built-in" : "Yours"}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{simulator.field}</p>
          <MarkdownContent content={simulator.summary} listen={false} className="text-sm" />
          <p className="text-xs text-muted-foreground">
            {sessionCount(simulator)} {sessionCount(simulator) === 1 ? "session" : "sessions"}
          </p>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={() => onStart(simulator)}
            disabled={busy || !simulator.active}
            className="min-h-11 sm:min-h-9"
          >
            <Play aria-hidden="true" /> New session
          </Button>
          {!isBuiltin ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => onToggle(simulator)}
                disabled={busy}
                className="min-h-11 sm:min-h-9"
              >
                {simulator.active ? "Turn off" : "Turn on"}
              </Button>
              <TwoTapButton
                label="Delete"
                armedLabel={`Tap again to delete ${simulator.name}`}
                onConfirm={() => onDelete(simulator)}
                disabled={busy}
              />
            </>
          ) : null}
        </div>
        {!simulator.active ? <p className="text-xs text-muted-foreground">Turn it on to start sessions from it.</p> : null}
      </li>
    );
  }

  return (
    <section aria-label="Your simulators" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-lg font-semibold">Your simulators</h2>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Difficulty for new sessions</span>
          <select
            value={difficulty}
            onChange={(event) => onDifficulty(event.target.value as SimulatorDifficulty)}
            disabled={busy}
            className="min-h-11 rounded-md border border-input bg-background px-3 text-base capitalize sm:min-h-9 sm:text-sm"
          >
            {SIMULATOR_DIFFICULTIES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </div>

      {active.length ? (
        <ul className="grid gap-4 md:grid-cols-2">{active.map(card)}</ul>
      ) : (
        <p className="text-sm text-muted-foreground">No active simulators. Create one, or turn one back on.</p>
      )}

      {inactive.length ? (
        <details className="rounded-lg border border-border p-4">
          <summary className="cursor-pointer rounded-md py-3 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring">
            Turned off ({inactive.length})
          </summary>
          <ul className="mt-4 grid gap-4 md:grid-cols-2">{inactive.map(card)}</ul>
        </details>
      ) : null}
    </section>
  );
}
