// src/features/practice/clarity-trainer/components/SpeakingTimer.tsx
/**
 * A stopwatch for practising out loud against the ideal length. It does not record audio: the
 * user times themselves, and dictates or types the answer into the box.
 */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

interface SpeakingTimerProps {
  targetSeconds: number;
}

export function SpeakingTimer({ targetSeconds }: SpeakingTimerProps) {
  const [running, setRunning] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  /** Time from earlier runs, so stop and start add up. */
  const [banked, setBanked] = useState(0);

  // Ticks only while running. The interval is cleared on stop and on unmount.
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [running]);

  const elapsed = banked + (running ? now - startedAt : 0);
  const overTarget = elapsed > targetSeconds * 1000;

  const start = () => {
    const t = Date.now();
    setStartedAt(t);
    setNow(t);
    setRunning(true);
  };

  const stop = () => {
    const t = Date.now();
    setBanked(banked + (t - startedAt));
    setNow(t);
    setRunning(false);
  };

  const reset = () => {
    setBanked(0);
    setRunning(false);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Button
          type="button"
          variant="outline"
          className="h-11 sm:h-11 gap-1.5 lg:h-8"
          aria-label={running ? "Stop speaking timer" : "Start speaking timer"}
          onClick={running ? stop : start}
        >
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {running ? "Stop" : "Start speaking"}
        </Button>
        <p className="tabular-nums">
          <span className={cn("font-semibold", overTarget && "text-amber-600 dark:text-amber-400")}>
            {formatTime(elapsed)}
          </span>{" "}
          <span className="text-muted-foreground">of about {formatTime(targetSeconds * 1000)}</span>
        </p>
        {banked > 0 && !running && (
          <Button type="button" variant="ghost" className="h-11 sm:h-11 gap-1.5 lg:h-8" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Time yourself out loud, then dictate with the mic button or type what you said. To hear yourself back, use{" "}
        <Link href="/practice/speech-rehearsal" className="inline-block py-2 underline underline-offset-2">Speech Rehearsal</Link>.
      </p>
    </div>
  );
}
