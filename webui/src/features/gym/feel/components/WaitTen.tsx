"use client";

/** Park an angry reply or an urge for ten minutes, then decide. The text never leaves this screen. */
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { recordDrillAction } from "../actions/inner";
import { suggestsDanger } from "../lib/safety";
import { BackToFeel } from "./BackToFeel";
import { Chip } from "./Chip";
import { PracticeLine, SafetyNote } from "./SafetyNote";
import { TwoMinutes } from "./TwoMinutes";

const WAIT_MS = 10 * 60_000;
const CHOICES = [
  { id: "send", label: "Do it calmly", said: "Read it once more, then go ahead in your own words." },
  { id: "change", label: "Change it", said: "Edit what you parked, then decide." },
  { id: "drop", label: "Let it go", said: "Let it go. That was a choice, not a loss." },
] as const;

export function WaitTen() {
  const [text, setText] = useState("");
  const [end, setEnd] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const waiting = end !== null && left > 0;
  const over = end !== null && left <= 0;

  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => setLeft(Math.ceil((end - Date.now()) / 1000)), 500);
    return () => window.clearInterval(timer);
  }, [waiting, end]);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <BackToFeel />
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Wait ten minutes</h1>
        <p className="text-sm text-muted-foreground">For an angry reply or an urge. Park it, wait, then decide. Nothing is saved, so keep this page open.</p>
      </header>
      <label className="block space-y-1 text-sm font-medium">
        What do you want to say or do? <span className="font-normal text-muted-foreground">(optional)</span>
        <Textarea value={text} maxLength={2000} onChange={(event) => setText(event.target.value)} className="min-h-24 text-base" />
      </label>
      {suggestsDanger(text) && <SafetyNote />}
      {end === null && (
        <Button className="h-11" onClick={() => { setEnd(Date.now() + WAIT_MS); setLeft(WAIT_MS / 1000); }}>Park it for 10 minutes</Button>
      )}
      {waiting && (
        <section className="space-y-3 rounded-xl border bg-card p-4">
          <p className="text-2xl font-bold tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>
          <TwoMinutes action="wait" />
          <Button variant="ghost" className="h-11" onClick={() => { setEnd(null); setLeft(0); }}>Stop waiting</Button>
        </section>
      )}
      {over && (
        <fieldset className="space-y-2" disabled={choice !== null}>
          <legend className="mb-2 font-medium">Ten minutes are up. What now?</legend>
          <div className="flex flex-wrap gap-2">
            {CHOICES.map((item) => (
              <Chip key={item.id} name="choice" label={item.label} checked={choice === item.id}
                onChange={() => { setChoice(item.id); void recordDrillAction("wait").catch(() => {}); }} />
            ))}
          </div>
        </fieldset>
      )}
      <p role="status" className="text-sm">{CHOICES.find((item) => item.id === choice)?.said}</p>
      <PracticeLine />
    </div>
  );
}
