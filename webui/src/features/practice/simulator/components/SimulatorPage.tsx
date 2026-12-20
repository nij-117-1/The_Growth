"use client";

/**
 * Virtual Simulator page. The learner starts a run (Kubernetes, Linux, Docker, or a named tool),
 * reads the task, types commands in the terminal, and gets the output, the task result, and the next
 * task. Runs are saved per user and listed below.
 */
import { useState, type FormEvent } from "react";
import { Play, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  deleteSimulatorRunAction,
  requestSimulatorHintAction,
  requestSimulatorNextTaskAction,
  runSimulatorCommandAction,
  startSimulatorRunAction,
} from "../actions";
import { ENVIRONMENTS } from "../lib/environments";
import {
  SIMULATOR_DIFFICULTIES,
  SIMULATOR_ENVIRONMENTS,
  type ActionResult,
  type SimRun,
  type SimulatorDifficulty,
  type SimulatorEnvironment,
} from "../types";
import { RunList } from "./RunList";
import { TaskPanel } from "./TaskPanel";
import { TerminalPanel } from "./TerminalPanel";

interface SimulatorPageProps {
  initialRuns: SimRun[];
  initialError: string | null;
}

interface HintState {
  runId: string;
  /** Number of tasks given when the hint was asked. A hint only applies to that task. */
  taskNumber: number;
  text: string;
}

export function SimulatorPage({ initialRuns, initialError }: SimulatorPageProps) {
  const [runs, setRuns] = useState<SimRun[]>(initialRuns);
  const [active, setActive] = useState<SimRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [hint, setHint] = useState<HintState | null>(null);
  const [environment, setEnvironment] = useState<SimulatorEnvironment>("kubernetes");
  const [customTool, setCustomTool] = useState("");
  const [difficulty, setDifficulty] = useState<SimulatorDifficulty>("easy");

  async function perform<T>(action: () => Promise<ActionResult<T>>): Promise<T | null> {
    setBusy(true);
    setError(null);
    const result = await action();
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return null;
    }
    return result.data;
  }

  function keep(run: SimRun) {
    setRuns((previous) => [run, ...previous.filter((item) => item.id !== run.id)]);
    setActive(run);
  }

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const run = await perform(() => startSimulatorRunAction({ environment, customTool, difficulty }));
    if (run) {
      setHint(null);
      keep(run);
    }
  }

  async function sendCommand(command: string) {
    if (!active) return;
    const run = await perform(() => runSimulatorCommandAction({ runId: active.id, command }));
    if (run) keep(run);
  }

  async function askHint() {
    if (!active) return;
    const data = await perform(() => requestSimulatorHintAction(active.id));
    if (data) {
      keep(data.run);
      setHint({ runId: data.run.id, taskNumber: data.run.pastTasks.length, text: data.hint });
    }
  }

  async function nextTask() {
    if (!active) return;
    const run = await perform(() => requestSimulatorNextTaskAction(active.id));
    if (run) keep(run);
  }

  async function remove() {
    if (!active) return;
    const id = active.id;
    const result = await perform(() => deleteSimulatorRunAction(id));
    if (result) {
      setRuns((previous) => previous.filter((item) => item.id !== id));
      setActive(null);
      setHint(null);
    }
  }

  const currentHint =
    active && hint && hint.runId === active.id && hint.taskNumber === active.pastTasks.length ? hint.text : null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
            <Terminal className="size-6" aria-hidden="true" /> Virtual Simulator
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Practise on a simulated system. Type real commands, read the output, and finish the task. The system is generated, so
            treat its output as a close imitation, not a real cluster.
          </p>
        </div>
        {active ? (
          <Button type="button" variant="outline" onClick={() => setActive(null)} className="min-h-11 sm:min-h-9" disabled={busy}>
            New simulation
          </Button>
        ) : null}
      </header>

      {error ? (
        <p role="alert" className="rounded-md border border-red-500/40 bg-red-500/5 p-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}

      {active ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <TerminalPanel run={active} busy={busy} onCommand={sendCommand} />
          <TaskPanel
            run={active}
            busy={busy}
            hint={currentHint}
            onHint={askHint}
            onNextTask={nextTask}
            onDelete={remove}
          />
        </div>
      ) : (
        <form onSubmit={start} className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6">
          <h2 className="text-lg font-semibold">Start a simulation</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">System</span>
              <select
                value={environment}
                onChange={(event) => setEnvironment(event.target.value as SimulatorEnvironment)}
                disabled={busy}
                className="min-h-11 rounded-md border border-input bg-background px-3 sm:min-h-9"
              >
                {SIMULATOR_ENVIRONMENTS.map((value) => (
                  <option key={value} value={value}>
                    {value === "custom" ? "Another tool (name it)" : ENVIRONMENTS[value].label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Difficulty</span>
              <select
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value as SimulatorDifficulty)}
                disabled={busy}
                className="min-h-11 rounded-md border border-input bg-background px-3 capitalize sm:min-h-9"
              >
                {SIMULATOR_DIFFICULTIES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {environment === "custom" ? (
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Tool name</span>
              <input
                value={customTool}
                onChange={(event) => setCustomTool(event.target.value)}
                disabled={busy}
                maxLength={60}
                placeholder="For example: git, psql, terraform"
                className="min-h-11 rounded-md border border-input bg-background px-3 sm:min-h-9"
              />
            </label>
          ) : null}
          <Button type="submit" disabled={busy} className="min-h-11 sm:min-h-9">
            <Play aria-hidden="true" /> {busy ? "Setting up…" : "Start"}
          </Button>
          {busy ? (
            <p role="status" className="text-sm text-muted-foreground">
              Building the starting system and the first task. This can take a few seconds.
            </p>
          ) : null}
        </form>
      )}

      <RunList runs={runs} activeId={active?.id ?? null} onOpen={(run) => { setHint(null); setActive(run); }} />
    </div>
  );
}
