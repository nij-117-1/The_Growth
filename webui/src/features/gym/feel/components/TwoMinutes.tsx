"use client";

/** One short action with an optional two-minute timer. */
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { breathAt } from "../lib/breath";
import { ACTIONS, type ActionId } from "../lib/calm";

const SECONDS = 120;

export function TwoMinutes({ action }: { action: ActionId }) {
  const [running, setRunning] = useState(false);
  const [second, setSecond] = useState(0);
  const active = running && second < SECONDS;

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setSecond((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [active]);

  const { title, steps } = ACTIONS[action];
  const left = SECONDS - second;
  return (
    <div className="space-y-2">
      <h3 className="font-semibold">{title}</h3>
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        {steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => { setSecond(0); setRunning(!active); }}>
          {active ? "Stop timer" : "Start 2-minute timer"}
        </Button>
        {active && <span className="text-sm tabular-nums text-muted-foreground">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>}
        <span role="status" className="text-sm font-medium">
          {second >= SECONDS ? "Time is up." : active && action === "breathe" ? (breathAt(second).phase === "in" ? "Breathe in" : "Breathe out") : ""}
        </span>
      </div>
    </div>
  );
}
