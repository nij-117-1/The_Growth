"use client";

/** Two-minute slow breathing with a visible guide. The circle grows on the in-breath and eases down on the out-breath. With reduced motion, only the words and timer change. */
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ACTIONS } from "../lib/calm";
import { BREATH, breathAt } from "../lib/breath";

const SECONDS = 120;

export function StressBreath({ onStart }: { onStart: () => void }) {
  const [running, setRunning] = useState(false);
  const [second, setSecond] = useState(0);
  const active = running && second < SECONDS;

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setSecond((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [active]);

  const { title, steps } = ACTIONS.breathe;
  const { phase } = breathAt(second);
  const left = SECONDS - second;
  const done = !active && second >= SECONDS;

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-semibold">{title}</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          {steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </div>
      <div className="flex flex-col items-center gap-3 py-2">
        <div
          aria-hidden="true"
          style={{ transitionDuration: `${phase === "in" ? BREATH.in : BREATH.out}s` }}
          className={`size-36 rounded-full border-2 border-primary bg-primary/15 transition-transform ease-in-out motion-reduce:transition-none ${active && phase === "out" ? "scale-75" : "scale-100"}`}
        />
        <p aria-hidden="true" className="min-h-6 text-base font-medium">
          {active ? (phase === "in" ? "Breathe in" : "Breathe out") : "Ready when you are"}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (active) {
              setRunning(false);
              return;
            }
            setSecond(0);
            setRunning(true);
            onStart();
          }}
        >
          {active ? "Stop timer" : "Start 2-minute timer"}
        </Button>
        {active && <span className="text-sm tabular-nums text-muted-foreground">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>}
      </div>
      <p role="status" className="text-center text-sm font-medium">{done ? "Time is up. Notice how your body feels now." : ""}</p>
    </div>
  );
}
