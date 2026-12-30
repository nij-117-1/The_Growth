"use client";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the pause asks how strong the feeling is before and after (optional, saved with the record), shows the phase, seconds left and a progress bar in words and not only in the circle, offers the next step on the spot (breathe again, see it another way, what helps me) instead of one dead-end link, and keeps the person's answers when a save fails. The help panel and the record sit below the main action, not above the title.

/** A one or two minute breathing pause. The circle only moves when motion is allowed. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { breathAt } from "../lib/breath";
import { saveMomentAction } from "../actions/inner";
import { CHANGES, type Change } from "../lib/calm";
import { describePause } from "../lib/pause";
import { INTENSITY } from "../types";
import { Chip } from "./Chip";
import { HelpNow, PracticeLine } from "./SafetyNote";

const SAVE_FAILED = "Could not save. Your answers are kept. Try again.";
const cap = (word: string) => word[0].toUpperCase() + word.slice(1);
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
/** Five strength chips: a tidy 3-column grid on phones, one centred row on wider screens. */
const STRENGTH_ROW = "grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:justify-center [&>label]:w-full sm:[&>label]:w-auto";

interface Saved {
  change: Change;
  before: number | null;
  after: number | null;
}

export function Breathing() {
  const [minutes, setMinutes] = useState(1);
  const [before, setBefore] = useState<number | null>(null);
  const [after, setAfter] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [second, setSecond] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [chosen, setChosen] = useState<Change | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [error, setError] = useState<string | null>(null);

  const total = minutes * 60;
  const done = second >= total;
  const active = running && !done;
  const remaining = total - second;
  const { phase, left } = breathAt(second);

  // Time comes from the clock, not from counting ticks, so a throttled background tab still ends on time.
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setSecond(Math.min(total, Math.floor((Date.now() - startedAt) / 1000))), 250);
    return () => window.clearInterval(timer);
  }, [active, startedAt, total]);

  const start = () => {
    setStartedAt(Date.now());
    setSecond(0);
    setRunning(true);
    setAfter(null);
    setChosen(null);
    setSaved(null);
    setError(null);
  };

  const stop = () => {
    setRunning(false);
    setSecond(0);
  };

  // The strength reported at the end becomes the starting point of the next pause.
  const again = () => {
    setBefore(after);
    start();
  };

  const persist = async (change: Change) => {
    setChosen(change);
    setSaving(true);
    setError(null);
    try {
      const result = await saveMomentAction({ family: null, action: "breathe", change, before, after });
      if (result.ok) {
        setSaved({ change, before, after });
        return;
      }
      setError(result.error);
    } catch {
      setError(SAVE_FAILED);
    } finally {
      setSaving(false);
    }
  };

  const phaseWord = done ? "Done" : active ? (phase === "in" ? "Breathe in" : "Breathe out") : "Ready";

  return (
    <div className="space-y-4">
      <nav aria-label="Back" className="text-sm">
        <Link
          href="/personal/feel"
          className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          ← Feel
        </Link>
      </nav>

      <header className="space-y-1 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Pause and Reframe</h1>
        <p className="text-sm text-muted-foreground">Breathe first. Then look at the moment again.</p>
      </header>

      <section aria-label="Breathing pause" className="space-y-5 rounded-2xl border border-border bg-card p-4 text-center sm:p-6">
        {!active && !done && (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">How long</legend>
              <div className="flex justify-center gap-2">
                {[1, 2].map((value) => (
                  <Chip
                    key={value}
                    name="minutes"
                    label={`${value} min`}
                    checked={minutes === value}
                    onChange={() => {
                      setMinutes(value);
                      setSecond(0);
                    }}
                  />
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">How strong is the feeling right now? (optional)</legend>
              <div className={STRENGTH_ROW}>
                {INTENSITY.map((label, index) => (
                  <Chip key={label} name="before" label={label} checked={before === index + 1} onChange={() => setBefore(index + 1)} />
                ))}
              </div>
            </fieldset>
          </>
        )}

        {/* The words sit on the card, not inside the circle, so their contrast holds in both themes. */}
        <div className="space-y-3">
          <div className="flex h-52 items-center justify-center">
            <div
              aria-hidden="true"
              className={cn(
                "size-40 rounded-full border-2 border-primary bg-accent motion-safe:transition-transform motion-safe:ease-in-out",
                active && phase === "in" ? "motion-safe:scale-125 motion-safe:duration-[4000ms]" : "motion-safe:scale-90 motion-safe:duration-[6000ms]",
              )}
            />
          </div>
          <p role="status" className="text-lg font-semibold text-foreground">
            {phaseWord}
          </p>
        </div>

        {active ? (
          <div className="space-y-2">
            <div
              role="progressbar"
              aria-label="Time in this pause"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={second}
              aria-valuetext={`${plural(remaining, "second")} left`}
              className="mx-auto h-2 w-full max-w-xs overflow-hidden rounded-full bg-muted"
            >
              <div className="h-full bg-primary motion-safe:transition-[width] motion-safe:duration-1000 motion-safe:ease-linear" style={{ width: `${(second / total) * 100}%` }} />
            </div>
            <p className="text-sm text-muted-foreground">
              {`${plural(left, "second")} of this breath · ${plural(remaining, "second")} left in the pause`}
            </p>
          </div>
        ) : done ? (
          <p className="text-sm text-muted-foreground">
            You breathed for {plural(minutes, "minute")}. Notice what has changed.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">In for 4, out for 6. Stop any time, or breathe at your own pace.</p>
        )}

        {!done && (
          <div className="flex flex-wrap justify-center gap-2">
            <Button className="h-11" variant={active ? "outline" : "default"} onClick={active ? stop : start}>
              {active ? "Stop" : "Start breathing"}
            </Button>
            <Link href="/gym/x/feel-reframe" className={cn(buttonVariants({ variant: "ghost" }), "h-11")}>
              Skip to reframing
            </Link>
          </div>
        )}

        {done && !saved && (
          <div className="space-y-4 border-t border-border pt-4">
            <fieldset>
              <legend className="mb-2 text-sm font-medium">How strong is it now? (optional)</legend>
              <div className={STRENGTH_ROW}>
                {INTENSITY.map((label, index) => (
                  <Chip key={label} name="after" label={label} checked={after === index + 1} onChange={() => setAfter(index + 1)} />
                ))}
              </div>
            </fieldset>
            <fieldset disabled={saving}>
              <legend className="mb-2 text-sm font-medium">How do you feel now?</legend>
              <div className="flex flex-wrap justify-center gap-2">
                {CHANGES.map((change) => (
                  <Chip key={change} name="change" label={cap(change)} checked={chosen === change} onChange={() => void persist(change)} />
                ))}
              </div>
            </fieldset>
            {saving && <p role="status" className="text-sm">Saving…</p>}
            {error && (
              <div role="alert" className="space-y-2 text-sm">
                <p>{error}</p>
                {chosen && (
                  <Button variant="outline" className="h-11" onClick={() => void persist(chosen)}>
                    Try saving again
                  </Button>
                )}
              </div>
            )}
          </div>
        )}

        {done && saved && (
          <div className="space-y-4 border-t border-border pt-4">
            <p role="status" className="font-semibold">
              Saved to your record: {describePause(saved)}.
            </p>
            <p className="text-sm text-muted-foreground">Next, look at the moment again, or see what has helped you before.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button className="h-11" onClick={again}>
                Breathe again
              </Button>
              <Link href="/gym/x/feel-reframe" className={cn(buttonVariants({ variant: "outline" }), "h-11")}>
                See it another way
              </Link>
              <Link href="/personal/feel/patterns" className={cn(buttonVariants({ variant: "ghost" }), "h-11")}>
                See what helps me
              </Link>
            </div>
          </div>
        )}
      </section>

      <div className="space-y-3">
        <HelpNow />
        <PracticeLine />
      </div>
    </div>
  );
}
