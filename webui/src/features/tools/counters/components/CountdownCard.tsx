// src/features/tools/counters/components/CountdownCard.tsx
"use client";

import { Pause, Play, RotateCcw, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { requestNotifyPermission } from "@/features/tools/reminders/lib/browser-notify";
import { primeBeep } from "../lib/beep";
import { formatClock, idleTimer, pauseTimer, remainingMs, startTimer } from "../lib/timer";
import type { Countdown, TimerState, TimerStatus } from "../types";

const STATUS_TEXT: Record<TimerStatus, string> = {
  idle: "Ready",
  running: "Running",
  paused: "Paused",
  done: "Time is up",
};

interface CountdownCardProps {
  countdown: Countdown;
  timer: TimerState;
  /** Current time from the page clock, 0 before its first tick. */
  now: number;
  onChange: (timer: TimerState) => void;
  onDelete: () => void;
}

/** One countdown: the time left, its progress, and buttons for start, pause, and reset. Delete asks first. */
export function CountdownCard({ countdown, timer, now, onChange, onDelete }: CountdownCardProps) {
  const durationMs = countdown.durationSec * 1000;
  const running = timer.status === "running";
  const left = running && now > 0 ? remainingMs(timer, now) : timer.remainingMs;
  const done = timer.status === "done";
  const toggleLabel = running ? "Pause" : timer.status === "paused" ? "Resume" : "Start";
  const fraction = durationMs > 0 ? Math.max(0, Math.min(1, left / durationMs)) : 0;

  function togglePlay() {
    const current = Date.now();
    if (running) {
      onChange(pauseTimer(timer, current));
      return;
    }
    const next = startTimer(timer, current);
    onChange(next);
    if (next.status === "running") {
      primeBeep();
      // Called synchronously from the click so the browser treats it as a user gesture.
      void requestNotifyPermission();
    }
  }

  function reset() {
    onChange(idleTimer(durationMs));
  }

  return (
    <Card>
      <CardHeader className="flex items-center gap-1">
        <CardTitle className="min-w-0 flex-1 break-words">{countdown.name}</CardTitle>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`Delete ${countdown.name}`}>
              <Trash2 className="text-destructive" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {countdown.name}?</AlertDialogTitle>
              <AlertDialogDescription>Its timer will be removed.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={onDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardHeader>

      <CardContent className="space-y-3">
        <p
          role="timer"
          aria-label={`${countdown.name} time left ${formatClock(left)}`}
          className={cn(
            "text-5xl font-bold tabular-nums tracking-tight md:text-6xl",
            done ? "text-primary" : "text-foreground",
          )}
        >
          {formatClock(left)}
        </p>

        <div
          role="progressbar"
          aria-label={`${countdown.name} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round((1 - fraction) * 100)}
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${fraction * 100}%` }} />
        </div>
        <p aria-live="polite" className={cn("text-sm", done ? "font-semibold text-primary" : "text-muted-foreground")}>
          {STATUS_TEXT[timer.status]}
        </p>

        <div className="flex gap-2">
          {done ? null : (
            <Button type="button" className="h-11 flex-1 md:h-9" aria-label={`${toggleLabel} ${countdown.name}`} onClick={togglePlay}>
              {running ? <Pause /> : <Play />}
              {toggleLabel}
            </Button>
          )}
          <Button
            type="button"
            variant={done ? "default" : "outline"}
            className={cn("h-11 md:h-9", done && "flex-1")}
            aria-label={`${done ? "Restart" : "Reset"} ${countdown.name}`}
            disabled={timer.status === "idle"}
            onClick={reset}
          >
            <RotateCcw />
            {done ? "Restart" : "Reset"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
