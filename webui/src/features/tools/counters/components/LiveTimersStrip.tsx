// src/features/tools/counters/components/LiveTimersStrip.tsx
"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requestNotifyPermission } from "@/features/tools/reminders/lib/browser-notify";
import type { CounterStore } from "../hooks/useCounterStore";
import { primeBeep } from "../lib/beep";
import { liveTimers } from "../lib/live";
import { formatClock, idleTimer, pauseTimer, remainingMs, startTimer } from "../lib/timer";
import type { TimerStatus } from "../types";

const STATUS_TEXT: Record<TimerStatus, string> = {
  idle: "Ready",
  running: "Running",
  paused: "Paused",
  done: "Time is up",
};

interface LiveTimersStripProps {
  store: CounterStore;
  /** Current time from the page clock, 0 before its first tick. */
  now: number;
  onOpenTimers: () => void;
}

/**
 * Running, paused, and finished countdowns, shown above the Counter tab so a timer is never
 * hidden. Pause, resume, and restart work from here too. Renders nothing when no timer is live.
 */
export function LiveTimersStrip({ store, now, onOpenTimers }: LiveTimersStripProps) {
  const items = liveTimers(store.countdowns, store.timers);
  if (items.length === 0) return null;

  function act(id: string, durationMs: number) {
    const timer = store.timers[id];
    if (!timer) return;
    const current = Date.now();
    if (timer.status === "running") {
      store.setTimer(id, pauseTimer(timer, current));
      return;
    }
    if (timer.status === "paused") {
      primeBeep();
      store.setTimer(id, startTimer(timer, current));
      return;
    }
    // Finished: start the same countdown again. Called from the click so the browser allows the prompts.
    primeBeep();
    void requestNotifyPermission();
    store.setTimer(id, startTimer(idleTimer(durationMs), current));
  }

  return (
    <section aria-labelledby="live-timers-title" className="space-y-2 rounded-xl border border-primary/30 bg-primary/5 p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="live-timers-title" className="text-sm font-semibold">
          Timers
        </h2>
        <Button type="button" variant="link" className="h-11 px-1 text-foreground md:h-8" onClick={onOpenTimers}>
          Open countdowns
        </Button>
      </div>
      <ul className="space-y-2">
        {items.map(({ countdown, timer }) => {
          const durationMs = countdown.durationSec * 1000;
          const left = timer.status === "running" && now > 0 ? remainingMs(timer, now) : timer.remainingMs;
          const actionLabel = timer.status === "running" ? "Pause" : timer.status === "paused" ? "Resume" : "Restart";
          const Icon = timer.status === "running" ? Pause : timer.status === "paused" ? Play : RotateCcw;
          return (
            <li key={countdown.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-card p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{countdown.name}</p>
                <p className="text-xs text-muted-foreground">{STATUS_TEXT[timer.status]}</p>
              </div>
              <p
                role="timer"
                aria-label={`${countdown.name} time left ${formatClock(left)}`}
                className={timer.status === "done" ? "text-2xl font-bold tabular-nums text-primary" : "text-2xl font-bold tabular-nums"}
              >
                {formatClock(left)}
              </p>
              <Button
                type="button"
                variant={timer.status === "done" ? "default" : "outline"}
                className="h-11 min-w-28 md:h-8"
                aria-label={`${actionLabel} ${countdown.name}`}
                onClick={() => act(countdown.id, durationMs)}
              >
                <Icon />
                {actionLabel}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
