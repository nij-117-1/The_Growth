"use client";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: with no master subject, the page gives a
// guided step to add one (not a red error); each simulator shows tasks passed across its sessions; the
// house layout is otherwise unchanged.
/**
 * Virtual Simulator page. The learner builds simulators for any environment, turns them on or off,
 * and starts as many sessions as they like from the active ones. A session is one attempt at a task
 * in one simulator; its inputs and replies are saved per user.
 */
import { useState } from "react";
import { ArrowLeft, Plus, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import { TwoTapButton } from "@/features/practice/battleground/components/TwoTapButton";
import {
  checkSessionGoalAction,
  deleteSessionAction,
  deleteSimulatorAction,
  sendSessionInputAction,
  sessionDebriefAction,
  sessionHintAction,
  sessionNextTaskAction,
  setSimulatorActiveAction,
  startSessionAction,
} from "../actions";
import type { ActionResult, Simulator, SimRun, SimulatorDifficulty } from "../types";
import { CreateSimulatorForm } from "./CreateSimulatorForm";
import { ErrorNote } from "./ErrorNote";
import { RunList } from "./RunList";
import { SimulatorLibrary } from "./SimulatorLibrary";
import { TaskPanel } from "./TaskPanel";
import { TerminalPanel } from "./TerminalPanel";

interface SimulatorPageProps {
  initialSimulators: Simulator[];
  initialRuns: SimRun[];
  initialError: string | null;
  /** No master subject is active yet. The page explains the next step instead of an error. */
  needsSubject: boolean;
}

type SessionView = "task" | "session";

interface HintState {
  runId: string;
  /** Tasks given when the hint was asked. A hint only applies to that task. */
  taskNumber: number;
  text: string;
}

/** The request in flight, so each control can say what it is doing. */
export type Pending = "start" | "send" | "check" | "hint" | "debrief" | "next" | "other";

export function SimulatorPage({ initialSimulators, initialRuns, initialError, needsSubject }: SimulatorPageProps) {
  const [simulators, setSimulators] = useState<Simulator[]>(initialSimulators);
  const [runs, setRuns] = useState<SimRun[]>(initialRuns);
  const [active, setActive] = useState<SimRun | null>(null);
  const [creating, setCreating] = useState(false);
  const [difficulty, setDifficulty] = useState<SimulatorDifficulty>("easy");
  const [pending, setPending] = useState<Pending | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);
  /** `from` places the message next to the control that failed. */
  const [error, setError] = useState<{ text: string; from: Pending } | null>(
    initialError && !needsSubject ? { text: initialError, from: "other" } : null,
  );
  const [hint, setHint] = useState<HintState | null>(null);
  /** A short confirmation of a change the user may not see, such as a simulator moving into "Turned off". */
  const [notice, setNotice] = useState<string | null>(null);
  /** Below lg the open session shows one of these at a time. From lg up both are on screen. */
  const [view, setView] = useState<SessionView>("task");
  const busy = pending !== null;

  async function perform<T>(kind: Pending, action: () => Promise<ActionResult<T>>): Promise<T | null> {
    setPending(kind);
    setError(null);
    setNotice(null);
    // A thrown or dropped request must not leave the page stuck in the busy state.
    const result = await action().catch(
      (): ActionResult<T> => ({ ok: false, error: "The request did not finish. Check your connection and try again." }),
    );
    setPending(null);
    if (!result.ok) {
      setError({ text: result.error, from: kind });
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

  function openSession(run: SimRun | null) {
    setHint(null);
    setError(null);
    setNotice(null);
    setActive(run);
    // Read the goal first on a new session; resume straight in the conversation.
    setView(run?.transcript.length ? "session" : "task");
    window.scrollTo({ top: 0 });
  }

  async function startSession(simulator: Simulator) {
    setStartingId(simulator.id);
    const run = await perform("start", () => startSessionAction({ simulatorId: simulator.id, difficulty }));
    setStartingId(null);
    if (run) {
      setHint(null);
      setView("task");
      keep(run, true);
      window.scrollTo({ top: 0 });
    }
  }

  async function toggle(simulator: Simulator) {
    const updated = await perform("other", () => setSimulatorActiveAction(simulator.id, !simulator.active));
    if (updated) {
      setSimulators((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(
        updated.active ? `${updated.name} is on. You can start sessions from it.` : `${updated.name} is turned off. Find it under "Turned off".`,
      );
    }
  }

  async function removeSimulator(simulator: Simulator) {
    const removed = await perform("other", () => deleteSimulatorAction(simulator.id));
    if (removed) {
      // The server keeps sessions of a deleted simulator (each holds its own copy), so they stay listed here too.
      setSimulators((previous) => previous.filter((item) => item.id !== simulator.id));
      setNotice(`${simulator.name} was deleted. Its sessions stay in the list.`);
    }
  }

  function simulatorSaved(simulator: Simulator, start: boolean) {
    setSimulators((previous) => [simulator, ...previous.filter((item) => item.id !== simulator.id)]);
    setCreating(false);
    setError(null);
    if (start) void startSession(simulator);
    else setNotice(`${simulator.name} was saved. Start a session from it below.`);
  }

  /** Returns true when the learner's message was sent, so the workspace can clear its draft. */
  async function sendInput(input: string): Promise<boolean> {
    if (!active) return false;
    const run = await perform("send", () => sendSessionInputAction({ runId: active.id, input }));
    if (run) keep(run);
    return run !== null;
  }

  async function checkGoal() {
    if (!active) return;
    const data = await perform("check", () => checkSessionGoalAction(active.id));
    if (data) keep(data.run);
  }

  async function askHint() {
    if (!active) return;
    const data = await perform("hint", () => sessionHintAction(active.id));
    if (data) {
      keep(data.run);
      setHint({ runId: data.run.id, taskNumber: data.run.pastTasks.length, text: data.hint });
    }
  }

  async function debrief() {
    if (!active) return;
    const run = await perform("debrief", () => sessionDebriefAction(active.id));
    if (run) keep(run);
  }

  async function nextTask() {
    if (!active) return;
    const run = await perform("next", () => sessionNextTaskAction(active.id));
    if (run) keep(run);
  }

  async function removeSession() {
    if (!active) return;
    const id = active.id;
    const result = await perform("other", () => deleteSessionAction(id));
    if (result) {
      setRuns((previous) => previous.filter((item) => item.id !== id));
      setActive(null);
      setHint(null);
      setNotice("The session was deleted.");
    }
  }

  const currentHint =
    active && hint && hint.runId === active.id && hint.taskNumber === active.pastTasks.length ? hint.text : null;
  const taskError = error && (error.from === "check" || error.from === "hint" || error.from === "debrief" || error.from === "next");
  const sendError = error?.from === "send" ? error.text : null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      {active ? (
        <header className="flex flex-wrap items-center justify-between gap-3 max-sm:flex-nowrap max-sm:justify-start">
          <h1 className="min-w-0 break-words text-xl font-bold tracking-tight sm:text-2xl">
            {active.simulator.name}
            <span className="block text-sm font-normal text-muted-foreground">
              {active.simulator.field} · simulated by AI, not real
            </span>
          </h1>
          <Button type="button" variant="outline" onClick={() => openSession(null)} disabled={busy} className="min-h-11 max-sm:order-first max-sm:size-11 max-sm:shrink-0 max-sm:px-0 sm:min-h-9">
            <ArrowLeft aria-hidden="true" /> <span className="max-sm:sr-only">All simulators</span>
          </Button>
        </header>
      ) : (
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
              <Terminal className="size-6" aria-hidden="true" /> Virtual Simulator
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Practise the real job where mistakes cost nothing: get a task, act on it, see what happens, and get judged on what
              you actually did.
            </p>
            <p className="max-w-2xl text-xs text-muted-foreground">
              The environment is AI-generated, so treat it as a close imitation. What you type is sent to an AI model.
            </p>
          </div>
          {!creating && !needsSubject ? (
            <Button type="button" variant="outline" onClick={() => setCreating(true)} disabled={busy} className="min-h-11 sm:min-h-9">
              <Plus aria-hidden="true" /> Create your own
            </Button>
          ) : null}
        </header>
      )}

      {needsSubject && !active ? (
        <section aria-label="Choose a subject first" className="max-w-2xl space-y-3 rounded-xl border border-border bg-card p-4 sm:p-6">
          <h2 className="text-lg font-semibold">Add a subject first</h2>
          <p className="text-sm text-muted-foreground">
            Simulators and their tasks are built around your subject, and your sessions are saved under it. Nothing has been
            lost: this page only needs a subject to be active.
          </p>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>Use <span className="font-medium">Add subject</span> at the top of the page, or pick one in the subject switcher.</li>
            <li>Come back here. Built-in simulators and your own will appear.</li>
          </ol>
        </section>
      ) : null}

      {error && !taskError && !sendError ? <ErrorNote message={error.text} /> : null}

      {notice && !error ? (
        <p role="status" className="rounded-md border border-success/30 bg-success/10 p-3 text-sm text-success">
          {notice}
        </p>
      ) : null}

      {active ? (
        <>
          {/* Phones and tablets: task and conversation are two views, so the input stays on screen. Both stay mounted. */}
          <div role="group" aria-label="Session view" className="grid grid-cols-2 gap-1 rounded-lg border border-input p-1 lg:hidden">
            {(["task", "session"] as const).map((value) => (
              <Button
                key={value}
                type="button"
                variant={view === value ? "default" : "ghost"}
                aria-pressed={view === value}
                onClick={() => setView(value)}
                className="min-h-11"
              >
                {value === "task" ? (active.taskDone ? "Task · finished" : "Task") : "Terminal"}
              </Button>
            ))}
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className={cn("min-w-0 space-y-4", view === "task" && !active.debrief && "max-lg:hidden")}>
              <div className={cn(view === "task" && "max-lg:hidden")}>
                <TerminalPanel
                  key={active.id}
                  run={active}
                  pending={pending}
                  error={sendError}
                  shown={view === "session"}
                  onShowTask={() => setView("task")}
                  onSend={sendInput}
                />
              </div>
              {active.debrief ? (
                <section aria-label="Debrief" className={cn("space-y-2", view === "session" && "max-lg:hidden")}>
                  <h2 className="text-lg font-semibold">Debrief</h2>
                  <p className="text-xs text-muted-foreground">Written by AI. Check important details against a trusted source.</p>
                  <MarkdownContent content={active.debrief} layout="cards" listen={false} />
                </section>
              ) : null}
            </div>
            <TaskPanel
              className={cn("max-lg:order-first lg:sticky lg:top-20", view === "session" && "max-lg:hidden")}
              run={active}
              pending={pending}
              hint={currentHint}
              error={taskError ? error.text : null}
              onCheck={checkGoal}
              onHint={askHint}
              onDebrief={debrief}
              onNextTask={nextTask}
            />
          </div>
          <div className={cn(view === "session" && "max-lg:hidden")}>
            <TwoTapButton
              label="Delete this session"
              armedLabel={`Tap again to delete this ${active.simulator.name} session`}
              onConfirm={removeSession}
              disabled={busy}
            />
          </div>
        </>
      ) : creating ? (
        <CreateSimulatorForm onSaved={simulatorSaved} onClose={() => setCreating(false)} />
      ) : needsSubject ? null : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          {simulators.length === 0 && error ? (
            // A failed load leaves the list empty; say so instead of inviting the user to create one.
            <p className="text-sm text-muted-foreground">Your simulators could not be loaded. Reload the page to try again.</p>
          ) : (
            <SimulatorLibrary
              simulators={simulators}
              runs={runs}
              difficulty={difficulty}
              busy={busy}
              startingId={startingId}
              onDifficulty={setDifficulty}
              onStart={startSession}
              onToggle={toggle}
              onDelete={removeSimulator}
            />
          )}
          {/* A returning learner wants to resume, so sessions come first on phones. */}
          {runs.length ? <RunList className="order-first lg:order-none" runs={runs} disabled={busy} onOpen={openSession} /> : null}
        </div>
      )}
    </div>
  );
}
