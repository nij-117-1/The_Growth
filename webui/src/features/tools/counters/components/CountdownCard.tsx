// src/features/tools/counters/components/CountdownCard.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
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
import {
  requestNotifyPermission,
  showBrowserNotification,
} from "@/features/tools/reminders/lib/browser-notify";
import { formatClock, idleTimer, pauseTimer, remainingMs, startTimer, syncTimer } from "../lib/timer";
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
  onChange: (timer: TimerState) => void;
  onDelete: () => void;
}

/** One countdown: the time left, its progress, and buttons for start, pause, and reset. Delete asks first. */
export function CountdownCard({ countdown, timer, onChange, onDelete }: CountdownCardProps) {
  const durationMs = countdown.durationSec * 1000;
  const running = timer.status === "running";
  // 0 until the first client tick, so server-rendered markup never shows a stale running clock.
  const [now, setNow] = useState(0);

  // The interval reads the latest timer through a ref so it never saves stale state.
  const latest = useRef({ timer, onChange, name: countdown.name });
  useEffect(() => {
    latest.current = { timer, onChange, name: countdown.name };
  });

  useEffect(() => {
    if (!running) return;
    // Seed the clock immediately so the first frame is not stale.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());
    const id = setInterval(() => {
      const current = Date.now();
      const { timer: active, onChange: save, name } = latest.current;
      setNow(current);
      if (active.status === "running" && active.endsAt !== null && current >= active.endsAt) {
        save(syncTimer(active, current));
        toast.success(`Time is up: ${name}`);
        showBrowserNotification("Time is up", name);
      }
    }, 250);
    return () => clearInterval(id);
  }, [running]);

  const left = running && now > 0 ? remainingMs(timer, now) : timer.remainingMs;
  const done = timer.status === "done";
  const toggleLabel = running ? "Pause" : timer.status === "paused" ? "Resume" : "Start";
  const fraction = durationMs > 0 ? Math.max(0, Math.min(1, left / durationMs)) : 0;

  function togglePlay() {
    const current = Date.now();
    setNow(current);
    if (running) {
      onChange(pauseTimer(timer, current));
      return;
    }
    const next = startTimer(timer, current);
    onChange(next);
    if (next.status === "running") {
      // Called synchronously from the click so the browser treats it as a user gesture.
      void requestNotifyPermission();
    }
  }

  function reset() {
    setNow(Date.now());
    onChange(idleTimer(durationMs));
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <CardTitle className="min-w-0 flex-1 truncate">{countdown.name}</CardTitle>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="ghost" size="icon" className="size-11 sm:size-8" aria-label={`Delete ${countdown.name}`}>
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
          <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${fraction * 100}%` }} />
        </div>
        <p aria-live="polite" className={cn("text-sm", done ? "font-semibold text-primary" : "text-muted-foreground")}>
          {STATUS_TEXT[timer.status]}
        </p>

        <div className="flex items-center justify-between">
          {done ? (
            <span />
          ) : (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-11 rounded-full"
              aria-label={`Reset ${countdown.name}`}
              disabled={timer.status === "idle"}
              onClick={reset}
            >
              <RotateCcw />
            </Button>
          )}
          {done ? (
            <Button
              type="button"
              size="icon"
              className="size-11 rounded-full"
              aria-label={`Restart ${countdown.name}`}
              onClick={reset}
            >
              <RotateCcw />
            </Button>
          ) : (
            <Button
              type="button"
              size="icon"
              className="size-11 rounded-full"
              aria-label={`${toggleLabel} ${countdown.name}`}
              onClick={togglePlay}
            >
              {running ? <Pause /> : <Play />}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
