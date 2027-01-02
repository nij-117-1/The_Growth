"use client";

/**
 * Focus: choose one open task, set a length (a preset or your own minutes), and work until the
 * timer ends. Rules are in lib/focus.ts. The timer state belongs to the page (useFocusTimer), so it
 * keeps running when a task is opened. The finished count lasts only while Tasks is open.
 */

// Adopted design (design-lab, 2027-01-02). Differs on purpose: two columns on desktop (the timer and the
// task being worked on on the left, the task queue on the right); the task is the headline of the timer;
// a custom length in minutes; one dot per session finished.

import { useState } from "react";
import { Check, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  FOCUS_MAX_MINUTES,
  FOCUS_MIN_MINUTES,
  FOCUS_PRESETS_MINUTES,
  formatRemaining,
  parseCustomMinutes,
  pauseFocus,
  resetFocus,
  setFocusLength,
  startFocus,
  type FocusState,
} from "../lib/focus";
import type { Task } from "../types";

/** Dots shown at most; past this the count is written after them. */
const DOT_LIMIT = 12;

interface FocusViewProps {
  /** Open tasks only. */
  tasks: Task[];
  timer: FocusState;
  onTimer: (update: (state: FocusState) => FocusState) => void;
  chosenId: string | null;
  onChoose: (id: string) => void;
  onOpen: (id: string) => void;
  onToggle: (task: Task) => void;
}

export function FocusView({ tasks, timer, onTimer, chosenId, onChoose, onOpen, onToggle }: FocusViewProps) {
  /** What is typed in the custom box, while the user is typing. Null shows the current length. */
  const [draft, setDraft] = useState<string | null>(null);
  const chosen = tasks.find((task) => task.id === chosenId) ?? null;

  const running = timer.status === "running";
  const paused = timer.status === "paused";
  const done = timer.status === "done";
  // A length cannot change mid-session: that would throw away the time left.
  const lengthLocked = running || paused;
  const fraction = timer.durationMs > 0 ? 1 - timer.remainingMs / timer.durationMs : 0;
  const minutes = Math.round(timer.durationMs / 60_000);
  const isPreset = (FOCUS_PRESETS_MINUTES as readonly number[]).includes(minutes);
  const statusText = paused ? "Paused" : running ? "Focusing" : done ? "Finished" : "Ready";
  const shownDots = Math.min(timer.finished, DOT_LIMIT);

  function pickPreset(value: number) {
    setDraft(null);
    onTimer((state) => setFocusLength(state, value));
  }

  function typeLength(text: string) {
    setDraft(text);
    const value = parseCustomMinutes(text);
    // Only a valid number changes the length; a half-typed one waits.
    if (value !== null) onTimer((state) => setFocusLength(state, value));
  }

  return (
    <section aria-labelledby="focus-heading" className="mx-auto grid w-full max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <h2 id="focus-heading" className="sr-only">
        Focus timer
      </h2>

      <div className="flex flex-col items-center gap-6 rounded-xl border border-border bg-card p-6 md:p-8">
        <div className="w-full min-w-0 text-center">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Working on</p>
          {chosen ? (
            <div className="mt-1 flex min-w-0 flex-wrap items-center justify-center gap-3">
              <p className="min-w-0 max-w-full truncate text-xl font-semibold">{chosen.title}</p>
              <Button type="button" variant="outline" size="sm" className="h-11 md:h-8" onClick={() => onToggle(chosen)}>
                <Check aria-hidden /> Mark done
              </Button>
            </div>
          ) : (
            <p className="mt-1 text-lg text-muted-foreground">Pick a task from the list to name this session.</p>
          )}
        </div>

        <div
          className="relative flex size-64 items-center justify-center rounded-full border-8 border-muted md:size-72"
          style={{ background: `conic-gradient(var(--primary) ${Math.round(fraction * 360)}deg, transparent 0)` }}
        >
          <div className="flex size-[calc(100%-1.5rem)] flex-col items-center justify-center rounded-full bg-background">
            <p className="text-5xl font-semibold tabular-nums md:text-6xl">{formatRemaining(timer.remainingMs)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{statusText}</p>
          </div>
        </div>

        {done && (
          <p role="status" className="text-center text-sm">
            Session done. Take a short break, then start the next one.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2">
          {running ? (
            <Button type="button" className="h-11 px-6 md:h-9" onClick={() => onTimer((state) => pauseFocus(state, Date.now()))}>
              <Pause aria-hidden /> Pause
            </Button>
          ) : (
            <Button type="button" className="h-11 px-6 md:h-9" onClick={() => onTimer((state) => startFocus(state, Date.now()))}>
              <Play aria-hidden /> {paused ? "Resume" : done ? "Start again" : "Start"}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            className="h-11 md:h-9"
            disabled={timer.status === "idle" && timer.remainingMs === timer.durationMs}
            onClick={() => onTimer((state) => resetFocus(state))}
          >
            <RotateCcw aria-hidden /> Reset
          </Button>
        </div>

        <div role="group" aria-label="Session length" className="flex w-full flex-col items-center gap-2">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <div className="flex gap-1 rounded-lg bg-muted/50 p-1">
              {FOCUS_PRESETS_MINUTES.map((value) => (
                <button
                  key={value}
                  type="button"
                  disabled={lengthLocked}
                  aria-pressed={isPreset && minutes === value}
                  onClick={() => pickPreset(value)}
                  className={cn(
                    "min-h-11 rounded-md px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 md:min-h-9",
                    isPreset && minutes === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
                  )}
                >
                  {value} min
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>or</span>
              <Input
                type="number"
                inputMode="numeric"
                min={FOCUS_MIN_MINUTES}
                max={FOCUS_MAX_MINUTES}
                step={1}
                placeholder="Custom"
                aria-label="Custom length in minutes"
                aria-describedby="focus-length-hint"
                disabled={lengthLocked}
                value={draft ?? (isPreset ? "" : String(minutes))}
                onChange={(event) => typeLength(event.target.value)}
                onBlur={() => setDraft(null)}
                className="h-11 w-24 text-foreground md:h-9"
              />
              <span>min</span>
            </div>
          </div>
          <p id="focus-length-hint" className="text-xs text-muted-foreground">
            {lengthLocked
              ? "Reset the timer to change the length."
              : `Your own length: ${FOCUS_MIN_MINUTES} to ${FOCUS_MAX_MINUTES} minutes.`}
          </p>
        </div>

        <div className="flex flex-col items-center gap-1">
          <p aria-hidden className="min-h-4 text-sm tracking-[0.35em] text-primary">
            {"●".repeat(shownDots)}
            {timer.finished > shownDots ? ` +${timer.finished - shownDots}` : ""}
          </p>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Finished this visit: <span className="font-medium text-foreground tabular-nums">{timer.finished}</span>
          </p>
        </div>
      </div>

      <aside aria-labelledby="focus-queue" className="rounded-xl border border-border bg-card p-4 lg:sticky lg:top-4">
        <h3 id="focus-queue" className="text-sm font-semibold">
          Pick what to work on
        </h3>
        {tasks.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No open tasks. Add one in Inbox, then come back here to focus on it.</p>
        ) : (
          <>
            <p className="mt-1 text-xs text-muted-foreground">{tasks.length} open. Choose one, then start.</p>
            <ul aria-label="Open tasks" className="mt-3 max-h-[60vh] space-y-1 overflow-y-auto pr-1">
              {tasks.map((task) => {
                const picked = task.id === chosenId;
                return (
                  <li key={task.id} className={cn("flex items-center gap-1 rounded-md", picked && "bg-primary/10")}>
                    <button
                      type="button"
                      aria-pressed={picked}
                      onClick={() => onChoose(task.id)}
                      className={cn(
                        "flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-9",
                        picked && "font-semibold",
                      )}
                    >
                      <span aria-hidden className={cn("size-3.5 shrink-0 rounded-full border", picked ? "border-primary bg-primary" : "border-muted-foreground")} />
                      <span className="min-w-0 truncate">{task.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpen(task.id)}
                      className="min-h-11 shrink-0 rounded-sm px-2 text-xs text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring md:min-h-9"
                    >
                      Open
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </aside>
    </section>
  );
}
