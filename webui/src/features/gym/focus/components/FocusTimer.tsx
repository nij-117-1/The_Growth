"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: "Start again" one-tap chips for recent tasks above the typed form; a progress bar under the countdown; a two-tap Discard so a running session is not lost by one stray tap; the page shows a 7-day summary above the timer.
/** One task, a countdown, a tap for each distraction, then a short look back. Survives a reload. */
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStoredText } from "../../components/useStoredText";
import { saveFocusAction } from "../actions";
import { FOCUS_MINUTES, parseRunning, spentMinutes, TASK_MAX, WENT, WENT_LABELS, type Running, type Went } from "../lib/focus";

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function FocusTimer({ recent = [] }: { recent?: string[] }) {
  const [stored, setStored] = useStoredText("gym.focus.running");
  const run = parseRunning(stored);
  const [task, setTask] = useState("");
  const [planned, setPlanned] = useState<number>(25);
  const [now, setNow] = useState(0);
  const [finishing, setFinishing] = useState<number | null>(null);
  const [went, setWent] = useState<Went>("okay");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [discardArmed, setDiscardArmed] = useState(false);
  const [pending, startTransition] = useTransition();
  const running = Boolean(run) && finishing === null;

  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick);
    const timer = window.setInterval(tick, 500);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [running]);

  const set = (next: Running | null) => setStored(next ? JSON.stringify(next) : "");
  const left = run && now ? run.startedAt + run.planned * 60_000 - now : null;

  const clear = () => {
    set(null);
    setFinishing(null);
    setError("");
    setDiscardArmed(false);
  };

  const startWith = (name: string) => {
    const time = Date.now();
    setNow(time);
    setMessage("");
    set({ id: crypto.randomUUID(), task: name, planned, startedAt: time, distractions: 0 });
  };

  const save = () => {
    if (!run || finishing === null) return;
    startTransition(async () => {
      const result = await saveFocusAction({ id: run.id, task: run.task, minutes: Math.max(1, finishing), distractions: run.distractions, went }).catch(() => ({ ok: false }));
      if (!result.ok) return setError("Could not save. Your session is kept, so try again.");
      setMessage("Saved. Take a short break.");
      setTask("");
      clear();
    });
  };

  if (!run) {
    return (
      <form
        className="space-y-4 rounded-xl border bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!task.trim()) return;
          startWith(task.trim());
        }}
      >
        <p role="status" className="font-medium empty:hidden">{message}</p>
        {recent.length > 0 && (
          <div className="space-y-2">
            <p id="focus-again" className="text-sm font-medium">Start again with the same task</p>
            <div role="group" aria-labelledby="focus-again" className="flex flex-wrap gap-2">
              {recent.map((name) => (
                <Button key={name} type="button" variant="outline" className="h-11 max-w-full justify-start" aria-label={`Start again: ${name}, ${planned} min`} onClick={() => startWith(name)}>
                  <span className="min-w-0 truncate">{name}</span>
                </Button>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">Or type something new below.</p>
          </div>
        )}
        <label className="block space-y-1 text-sm font-medium">
          The one thing you will work on
          <Input className="h-11 text-base" value={task} maxLength={TASK_MAX} placeholder="For example: read chapter 3" onChange={(e) => setTask(e.target.value)} />
        </label>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">How long?</legend>
          <div className="flex flex-wrap gap-2">
            {FOCUS_MINUTES.map((minutes) => (
              <label key={minutes} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-ring">
                <input type="radio" name="focus-minutes" className="accent-primary" checked={planned === minutes} onChange={() => setPlanned(minutes)} />
                {minutes} min
              </label>
            ))}
          </div>
        </fieldset>
        <p className="text-sm text-muted-foreground">First put your phone out of reach and close what you do not need.</p>
        <Button type="submit" className="h-11 w-full sm:w-auto" disabled={!task.trim()}>
          Start
        </Button>
      </form>
    );
  }

  const total = run.planned * 60_000;
  const used = left === null ? 0 : Math.min(100, Math.max(0, ((total - left) / total) * 100));

  return (
    <section aria-label="Focus session" className="space-y-4 rounded-xl border bg-card p-4">
      <p className="font-medium break-words">{run.task}</p>
      {finishing === null ? (
        <>
          <p role="timer" aria-label="Time left" className="text-5xl font-bold tabular-nums">{left === null ? "…" : clock(left)}</p>
          <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-500" style={{ width: `${used}%` }} />
          </div>
          <p role="status" className="text-sm text-muted-foreground">{left !== null && left <= 0 ? "Time is up. Finish when you are ready." : ""}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="h-11" onClick={() => set({ ...run, distractions: run.distractions + 1 })}>
              I got distracted ({run.distractions})
            </Button>
            <Button className="h-11" onClick={() => setFinishing(spentMinutes(run, Date.now()))}>
              Finish
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">Noticing and coming back is the practice.</p>
        </>
      ) : (
        <>
          <p className="text-sm">
            {finishing} {finishing === 1 ? "minute" : "minutes"}, {run.distractions} {run.distractions === 1 ? "distraction" : "distractions"}.
          </p>
          <fieldset>
            <legend className="mb-1 text-sm font-medium">How did it go?</legend>
            <div className="flex flex-wrap gap-2">
              {WENT.map((value) => (
                <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-ring">
                  <input type="radio" name="focus-went" className="accent-primary" checked={went === value} onChange={() => setWent(value)} />
                  {WENT_LABELS[value]}
                </label>
              ))}
            </div>
          </fieldset>
          <Button className="h-11" onClick={save} disabled={pending}>
            {pending ? "Saving…" : "Save session"}
          </Button>
        </>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button
        variant="ghost"
        className="h-11"
        onBlur={() => setDiscardArmed(false)}
        onClick={() => {
          if (!discardArmed) return setDiscardArmed(true);
          clear();
        }}
        disabled={pending}
      >
        {discardArmed ? "Tap again to discard this session" : "Discard this session"}
      </Button>
    </section>
  );
}
