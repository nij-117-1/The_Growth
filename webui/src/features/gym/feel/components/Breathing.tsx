"use client";

/** A one or two minute breathing pause. The circle only moves when motion is allowed. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { breathAt } from "../lib/breath";
import { saveMomentAction } from "../actions/inner";
import { CHANGES, type Change } from "../lib/calm";
import { BackToFeel } from "./BackToFeel";
import { Chip } from "./Chip";
import { PracticeLine } from "./SafetyNote";

export function Breathing() {
  const [minutes, setMinutes] = useState(1);
  const [running, setRunning] = useState(false);
  const [second, setSecond] = useState(0);
  const [felt, setFelt] = useState<Change | null>(null);
  const [note, setNote] = useState("");
  const rate = async (change: Change) => {
    setFelt(change);
    try {
      const result = await saveMomentAction({ family: null, action: "breathe", change, before: null, after: null });
      if (result.ok) return setNote("Saved.");
    } catch {}
    setFelt(null);
    setNote("Could not save. Try again.");
  };
  const total = minutes * 60;
  const done = second >= total;
  const active = running && !done;
  const { phase, left } = breathAt(second);

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setSecond((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [active]);

  const next = (
    <Link href="/gym/x/feel-reframe" className={cn(buttonVariants({ variant: done ? "default" : "ghost" }), "h-11 sm:h-11")}>
      {done ? "Now see it another way" : "Skip to reframing"}
    </Link>
  );

  return (
    <div className="mx-auto w-full max-w-xl space-y-4 text-center">
      <div className="text-left">
        <BackToFeel />
      </div>
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Pause and Reframe</h1>
        <p className="text-sm text-muted-foreground">Breathe first. Then look at the moment again.</p>
      </header>

      {!active && !done && (
        <fieldset>
          <legend className="sr-only">How long</legend>
          <div className="flex justify-center gap-2">
            {[1, 2].map((value) => (
              <Chip key={value} name="minutes" label={`${value} min`} checked={minutes === value}
                onChange={() => { setMinutes(value); setSecond(0); }} />
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex h-56 items-center justify-center">
        <div aria-hidden="true"
          className={cn(
            "absolute size-40 rounded-full border-2 border-primary bg-accent motion-safe:transition-transform motion-safe:ease-in-out",
            active && phase === "in" ? "motion-safe:scale-125 motion-safe:duration-4000" : "motion-safe:scale-90 motion-safe:duration-6000",
          )}
        />
        <p role="status" className="relative text-lg font-semibold text-accent-foreground">
          {done ? "Done" : active ? (phase === "in" ? "Breathe in" : "Breathe out") : "Ready"}
        </p>
      </div>
      <p className="text-sm text-muted-foreground">
        {active ? `${left} · ${total - second} seconds to go` : "In for 4, out for 6. Stop any time, or breathe at your own pace."}
      </p>

      {done && (
        <fieldset disabled={felt !== null}>
          <legend className="mx-auto mb-2 text-sm font-medium">How do you feel now?</legend>
          <div className="flex justify-center gap-2">
            {CHANGES.map((change) => (
              <Chip key={change} name="change" label={change[0].toUpperCase() + change.slice(1)} checked={felt === change} onChange={() => void rate(change)} />
            ))}
          </div>
        </fieldset>
      )}
      <p role="status" className="text-sm">{note}</p>

      <div className="flex flex-wrap justify-center gap-2">
        {!done && (
          <Button className="h-11" variant={active ? "outline" : "default"}
            onClick={() => { setSecond(0); setRunning(!active); setFelt(null); setNote(""); }}>
            {active ? "Stop" : "Start breathing"}
          </Button>
        )}
        {next}
        {done && (
          <Button variant="outline" className="h-11" onClick={() => { setSecond(0); setRunning(true); setFelt(null); setNote(""); }}>
            Breathe again
          </Button>
        )}
      </div>
      <PracticeLine />
    </div>
  );
}
