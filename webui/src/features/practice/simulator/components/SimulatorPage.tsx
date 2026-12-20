"use client";

/**
 * Virtual Simulator page. The learner builds simulators for any environment, turns them on or off,
 * and starts as many sessions as they like from the active ones. A session is one attempt at a task
 * in one simulator; its inputs and replies are saved per user.
 */
import { useState } from "react";
import { ArrowLeft, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  checkSessionGoalAction,
  deleteSessionAction,
  deleteSimulatorAction,
  sendSessionInputAction,
  sessionHintAction,
  sessionNextTaskAction,
  setSimulatorActiveAction,
  startSessionAction,
} from "../actions";
import type { ActionResult, Simulator, SimRun, SimulatorDifficulty } from "../types";
import { CreateSimulatorForm } from "./CreateSimulatorForm";
import { RunList } from "./RunList";
import { SimulatorLibrary } from "./SimulatorLibrary";
import { TaskPanel } from "./TaskPanel";
import { TerminalPanel } from "./TerminalPanel";

interface SimulatorPageProps {
  initialSimulators: Simulator[];
  initialRuns: SimRun[];
  initialError: string | null;
}

interface HintState {
  runId: string;
  /** Tasks given when the hint was asked. A hint only applies to that task. */
  taskNumber: number;
  text: string;
}

export function SimulatorPage({ initialSimulators, initialRuns, initialError }: SimulatorPageProps) {
  const [simulators, setSimulators] = useState<Simulator[]>(initialSimulators);
  const [runs, setRuns] = useState<SimRun[]>(initialRuns);
  const [active, setActive] = useState<SimRun | null>(null);
  const [creating, setCreating] = useState(false);
  const [difficulty, setDifficulty] = useState<SimulatorDifficulty>("easy");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [hint, setHint] = useState<HintState | null>(null);
  /** A short confirmation of a change the user may not see, such as a simulator moving into "Turned off". */
  const [notice, setNotice] = useState<string | null>(null);

  async function perform<T>(action: () => Promise<ActionResult<T>>): Promise<T | null> {
    setBusy(true);
    setError(null);
    setNotice(null);
    // A thrown or dropped request must not leave the page stuck in the busy state.
    const result = await action().catch(
      (): ActionResult<T> => ({ ok: false, error: "The request did not finish. Check your connection and try again." }),
    );
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return null;
    }
    return result.data;
  }

  /**
   * Saves a run and shows it. A late reply only replaces the open session when it is that same
   * session, so a reply that arrives after the user has left it does not reopen it.
   */
  function keep(run: SimRun, open = false) {
    setRuns((previous) => [run, ...previous.filter((item) => item.id !== run.id)]);
    setActive((current) => (open || current?.id === run.id ? run : current));
  }

  async function startSession(simulator: Simulator) {
    const run = await perform(() => startSessionAction({ simulatorId: simulator.id, difficulty }));
    if (run) {
      setHint(null);
      keep(run, true);
    }
  }

  async function toggle(simulator: Simulator) {
    const updated = await perform(() => setSimulatorActiveAction(simulator.id, !simulator.active));
    if (updated) {
      setSimulators((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(
        updated.active ? `${updated.name} is on. You can start sessions from it.` : `${updated.name} is turned off. Find it under "Turned off".`,
      );
    }
  }

  async function removeSimulator(simulator: Simulator) {
    const removed = await perform(() => deleteSimulatorAction(simulator.id));
    if (removed) {
      // The server keeps sessions of a deleted simulator (each holds its own copy), so they stay listed here too.
      setSimulators((previous) => previous.filter((item) => item.id !== simulator.id));
      setNotice(`${simulator.name} was deleted. Its sessions stay in the list.`);
    }
  }

  function simulatorSaved(simulator: Simulator) {
    setSimulators((previous) => [simulator, ...previous.filter((item) => item.id !== simulator.id)]);
    setCreating(false);
    setError(null);
    setNotice(`${simulator.name} was saved. Start a session from it below.`);
  }

  /** Returns true when the learner's message was sent, so the workspace can clear its draft. */
  async function sendInput(input: string): Promise<boolean> {
    if (!active) return false;
    const run = await perform(() => sendSessionInputAction({ runId: active.id, input }));
    if (run) keep(run);
    return run !== null;
  }

  async function checkGoal() {
    if (!active) return;
    const data = await perform(() => checkSessionGoalAction(active.id));
    if (data) keep(data.run);
  }

  async function askHint() {
    if (!active) return;
    const data = await perform(() => sessionHintAction(active.id));
    if (data) {
      keep(data.run);
      setHint({ runId: data.run.id, taskNumber: data.run.pastTasks.length, text: data.hint });
    }
  }

  async function nextTask() {
    if (!active) return;
    const run = await perform(() => sessionNextTaskAction(active.id));
    if (run) keep(run);
  }

  async function removeSession() {
    if (!active) return;
    const id = active.id;
    const result = await perform(() => deleteSessionAction(id));
    if (result) {
      setRuns((previous) => previous.filter((item) => item.id !== id));
      setActive(null);
      setHint(null);
      setNotice("The session was deleted.");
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
            Build a simulator for any environment, then run as many sessions as you like. Work the task in your own way. When you
            think the goal is met, press Check goal. The environment is AI-generated, so treat it as a close imitation. Your
            descriptions and messages are sent to an AI model to build and run it.
          </p>
        </div>
        {active ? (
          <Button type="button" variant="outline" onClick={() => setActive(null)} disabled={busy} className="min-h-11 sm:min-h-9">
            <ArrowLeft aria-hidden="true" /> Back to simulators
          </Button>
        ) : !creating ? (
          <Button type="button" onClick={() => setCreating(true)} className="min-h-11 sm:min-h-9">
            Create a simulator
          </Button>
        ) : null}
      </header>

      {error ? (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {notice && !error ? (
        <p role="status" className="rounded-md border border-success/30 bg-success/10 p-3 text-sm text-success">
          {notice}
        </p>
      ) : null}

      {active ? (
        <>
          <p className="text-sm text-muted-foreground">
            Session in <span className="font-medium text-foreground">{active.simulator.name}</span>
          </p>
          {/* On phones the task (goal, check, hint) comes first, so the goal is not pushed below a tall transcript. */}
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
            <TerminalPanel run={active} busy={busy} onSend={sendInput} />
            <TaskPanel
              className="order-first lg:order-none"
              run={active}
              busy={busy}
              hint={currentHint}
              onCheck={checkGoal}
              onHint={askHint}
              onNextTask={nextTask}
              onDelete={removeSession}
            />
          </div>
        </>
      ) : (
        <>
          {creating ? (
            <CreateSimulatorForm onSaved={simulatorSaved} onClose={() => setCreating(false)} />
          ) : null}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            {simulators.length === 0 && error ? (
              // A failed load leaves the list empty; say so instead of inviting the user to create one.
              <p className="text-sm text-muted-foreground">Your simulators could not be loaded. Reload the page to try again.</p>
            ) : (
              <SimulatorLibrary
                simulators={simulators}
                runs={runs}
                difficulty={difficulty}
                busy={busy}
                onDifficulty={setDifficulty}
                onStart={startSession}
                onToggle={toggle}
                onDelete={removeSimulator}
              />
            )}
            <RunList runs={runs} activeId={null} onOpen={(run) => { setHint(null); setActive(run); }} />
          </div>
        </>
      )}
    </div>
  );
}
