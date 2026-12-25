"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { stepMinutes } from "../../cookbook/dish";
import { FoodSafetyRules } from "./FoodSafetyRules";

/** Keeps the screen on while cooking, where the browser supports it. */
function useWakeLock() {
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    let live = true;
    const request = async () => {
      try {
        const next = await navigator.wakeLock?.request("screen");
        if (live) lock = next ?? null;
        else void next?.release();
      } catch {
        // Not allowed (low battery, hidden tab): cooking still works.
      }
    };
    const onVisible = () => void (document.visibilityState === "visible" && request());
    void request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release().catch(() => {});
    };
  }, []);
}

/** Counts down from a fixed end time, so it stays right if the tab sleeps. */
function Timer({ preset }: { preset: number }) {
  const [minutes, setMinutes] = useState(preset);
  const [end, setEnd] = useState<number | null>(null);
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (end === null) return;
    const id = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) {
        navigator.vibrate?.([400, 200, 400]);
        window.clearInterval(id);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [end]);

  if (end !== null) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p role={left === 0 ? "alert" : "timer"} className="text-3xl font-bold tabular-nums">
          {left === 0 ? "Time is up" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}
        </p>
        <Button variant="outline" className="h-12" onClick={() => setEnd(null)}>{left === 0 ? "Clear" : "Stop timer"}</Button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-2 text-base">
        Minutes
        <input type="number" min={1} max={600} className="h-12 w-24 rounded-md border border-border bg-card px-2" value={minutes || ""} onChange={(e) => setMinutes(Number(e.target.value))} />
      </label>
      <Button variant="outline" className="h-12" disabled={!(minutes >= 1 && minutes <= 600)} onClick={() => { setLeft(minutes * 60); setEnd(Date.now() + minutes * 60_000); }}>Start timer</Button>
    </div>
  );
}

function Steps({ steps, onDone }: { steps: string[]; onDone: () => void }) {
  const [at, setAt] = useState(0);
  useWakeLock();
  const last = at === steps.length - 1;
  return (
    <div className="space-y-4">
      <p role="status" className="text-sm text-muted-foreground">Step {at + 1} of {steps.length}</p>
      <p className="text-2xl leading-snug break-words">{steps[at]}</p>
      {/* One timer per step stays mounted, so it keeps running while you read ahead. */}
      {steps.map((step, index) => (
        <div key={index} hidden={index !== at}><Timer preset={stepMinutes(step) ?? 5} /></div>
      ))}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-14 text-base" disabled={at === 0} onClick={() => setAt(at - 1)}>Back</Button>
        <Button className="h-14 text-base" onClick={() => (last ? onDone() : setAt(at + 1))}>{last ? "Finish" : "Next step"}</Button>
      </div>
      <FoodSafetyRules />
    </div>
  );
}

export function CookMode({ name, steps }: { name: string; steps: string[] }) {
  const [open, setOpen] = useState(false);
  if (!steps.length) return null;
  return (
    <>
      <Button type="button" variant="outline" className="h-11" onClick={() => setOpen(true)}>Cook mode</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        {/* A stray tap with wet hands must not close it and lose the timers. */}
        <DialogContent className="max-h-[95dvh] overflow-y-auto sm:max-w-2xl" onInteractOutside={(e) => e.preventDefault()}>
          <DialogTitle>{name}</DialogTitle>
          <DialogDescription>The screen stays on where your browser allows it.</DialogDescription>
          <Steps steps={steps} onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
