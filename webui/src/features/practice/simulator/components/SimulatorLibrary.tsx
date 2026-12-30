"use client";

/**
 * Your simulators. Active ones can start sessions; turned-off ones keep their sessions and can be
 * switched back on. Built-in simulators are always active and cannot be deleted.
 */
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TwoTapButton } from "@/features/practice/battleground/components/TwoTapButton";
import { SIMULATOR_DIFFICULTIES, type Simulator, type SimRun, type SimulatorDifficulty } from "../types";

/** What each level means for the learner. The model's version is DIFFICULTY_GUIDE. */
const DIFFICULTY_HELP: Record<SimulatorDifficulty, string> = {
  easy: "One step, and the goal names what to change.",
  medium: "A few linked steps. The goal states the outcome only.",
  hard: "Something is broken and you only get the symptoms.",
};

interface SimulatorLibraryProps {
  simulators: Simulator[];
  runs: SimRun[];
  difficulty: SimulatorDifficulty;
  busy: boolean;
  /** The simulator whose session is being set up. */
  startingId: string | null;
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
  startingId,
  onDifficulty,
  onStart,
  onToggle,
  onDelete,
}: SimulatorLibraryProps) {
  // Your own simulators first: you built them to use them.
  const active = [...simulators.filter((item) => item.active)].sort(
    (a, b) => Number(a.source === "builtin") - Number(b.source === "builtin"),
  );
  const inactive = simulators.filter((item) => !item.active);

  function card(simulator: Simulator) {
    const isBuiltin = simulator.source === "builtin";
    const own = runs.filter((run) => run.simulator.id === simulator.id);
    const count = own.length;
    const passed = own.reduce((sum, run) => sum + run.tasksPassed, 0);
    return (
      <li key={simulator.id} className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <div className="space-y-1">
          <h3 className="font-semibold break-words">{simulator.name}</h3>
          <p className="text-xs text-muted-foreground">
            {simulator.field}
            {isBuiltin ? "" : " · Yours"}
            {count ? ` · ${count} ${count === 1 ? "session" : "sessions"} · ${passed} ${passed === 1 ? "task" : "tasks"} passed` : ""}
          </p>
          <p className="text-sm break-words">{simulator.summary}</p>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-2">
          {simulator.active ? (
            <Button
              type="button"
              onClick={() => onStart(simulator)}
              disabled={busy}
              aria-label={`Start a session: ${simulator.name}`}
              className="min-h-11 max-sm:flex-1 sm:min-h-9"
            >
              <Play aria-hidden="true" /> {startingId === simulator.id ? "Setting up…" : "Start"}
            </Button>
          ) : null}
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
                className="min-h-11 sm:min-h-9"
              />
            </>
          ) : null}
        </div>
      </li>
    );
  }

  return (
    <section aria-label="Simulators" className="min-w-0 space-y-4">
      <fieldset disabled={busy} className="space-y-1">
        <legend className="mb-2 text-lg font-semibold">Start a new session</legend>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="inline-flex rounded-md border border-input p-0.5 max-sm:flex max-sm:w-full">
            {SIMULATOR_DIFFICULTIES.map((value) => (
              <label key={value} className="cursor-pointer max-sm:flex-1">
                <input
                  type="radio"
                  name="simulator-difficulty"
                  value={value}
                  checked={difficulty === value}
                  onChange={() => onDifficulty(value)}
                  className="peer sr-only"
                />
                <span className="flex min-h-11 items-center rounded px-4 max-sm:justify-center text-sm capitalize peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring sm:min-h-8">
                  {value}
                </span>
              </label>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">{DIFFICULTY_HELP[difficulty]}</p>
        </div>
      </fieldset>

      {startingId ? (
        <p role="status" className="text-sm text-muted-foreground">
          Building the environment and your first task. This can take a few seconds.
        </p>
      ) : null}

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
