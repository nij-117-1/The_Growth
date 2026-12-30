"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: a numbered beat row shows the current beat, the bar and the silent bars (sound alone hid them); Start sits beside the beat row at the top instead of at the bottom; the speed shows its tempo name and has -5, -1, +1, +5 buttons for phones, not only the slider.
/** A steady click, with optional silent bars so you have to keep time yourself. */
import { useEffect, useId, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { tone, useAudio } from "./audio";
import { Choices } from "./Choices";
import { beatSeconds, clampBpm, clickFor, MAX_BPM, MIN_BPM, tempoName } from "../lib/metronome";

const BEATS = [2, 3, 4, 6].map((value) => ({ value, label: String(value) }));
const DROPS = [
  { value: 0, label: "Never" },
  { value: 4, label: "Every 4th bar" },
  { value: 2, label: "Every 2nd bar" },
] as const;
const NUDGES = [
  { change: -5, label: "−5" },
  { change: -1, label: "−1" },
  { change: 1, label: "+1" },
  { change: 5, label: "+5" },
] as const;

/** What the display shows for the beat that is sounding now. Null when stopped. */
type Shown = { beat: number; bar: number; silent: boolean } | null;

export function Metronome() {
  const audio = useAudio();
  const sliderId = useId();
  const [bpm, setBpm] = useState(80);
  const [beats, setBeats] = useState(4);
  const [drop, setDrop] = useState<number>(0);
  const [running, setRunning] = useState(false);
  const [shown, setShown] = useState<Shown>(null);
  const [error, setError] = useState("");
  const settings = useRef({ bpm, beats, drop });
  const timer = useRef<number | undefined>(undefined);
  const visuals = useRef(new Set<number>());

  useEffect(() => {
    settings.current = { bpm, beats, drop };
  }, [bpm, beats, drop]);
  useEffect(
    () => () => {
      window.clearInterval(timer.current);
      visuals.current.forEach((id) => window.clearTimeout(id));
      visuals.current.clear();
    },
    [],
  );

  const stop = () => {
    window.clearInterval(timer.current);
    visuals.current.forEach((id) => window.clearTimeout(id));
    visuals.current.clear();
    setRunning(false);
    setShown(null);
  };

  const start = () => {
    const context = audio();
    if (!context) return setError("This browser cannot play sound.");
    setError("");
    let beat = 0;
    let next = context.currentTime + 0.1;
    // Scheduled a little ahead on the audio clock, so timer jitter is not heard.
    // Each beat's light is set by a timer that fires when that beat sounds.
    const schedule = () => {
      // After the tab slept, carry on from now instead of playing the missed clicks at once.
      next = Math.max(next, context.currentTime);
      while (next < context.currentTime + 0.15) {
        const now = settings.current;
        const click = clickFor(beat, now.beats, now.drop);
        if (!click.silent) tone(context, click.accent ? 1500 : 1000, next, 0.05, 0.3);
        const value: Shown = { beat: beat % now.beats, bar: Math.floor(beat / now.beats) + 1, silent: click.silent };
        const id = window.setTimeout(
          () => {
            visuals.current.delete(id);
            setShown(value);
          },
          Math.max(0, (next - context.currentTime) * 1000),
        );
        visuals.current.add(id);
        next += beatSeconds(now.bpm);
        beat += 1;
      }
    };
    schedule();
    timer.current = window.setInterval(schedule, 25);
    setRunning(true);
  };

  const nudge = (change: number) => setBpm((current) => clampBpm(current + change));
  const tempo = tempoName(bpm);
  const status = !running
    ? "Press Start to hear the click."
    : shown?.silent
      ? "Silent bar: keep the beat yourself."
      : "Keep with the click.";

  return (
    <div className="space-y-4">
      <section aria-label="Metronome" className="grid gap-6 rounded-xl border bg-card p-4 sm:grid-cols-2 sm:p-6">
        <div className="flex flex-col gap-4">
          <div aria-hidden="true" className="flex flex-wrap gap-2">
            {Array.from({ length: beats }, (_, index) => {
              const lit = shown !== null && !shown.silent && shown.beat === index;
              const dashed = shown?.silent === true;
              return (
                <span
                  key={index}
                  className={`flex size-10 items-center justify-center rounded-full border-2 text-sm font-semibold tabular-nums transition-colors motion-reduce:transition-none ${
                    lit
                      ? "border-primary bg-primary text-primary-foreground"
                      : dashed
                        ? "border-dashed border-muted-foreground text-muted-foreground"
                        : "border-border text-muted-foreground"
                  }`}
                >
                  {index + 1}
                </span>
              );
            })}
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{running && shown ? `Bar ${shown.bar}` : "Not playing"}</p>
            <p role="status" className="text-base font-medium">
              {status}
            </p>
          </div>
          <Button className="h-12 w-full px-6 text-base sm:w-auto" onClick={running ? stop : start}>
            {running ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
            {running ? "Stop" : "Start"}
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor={sliderId} className="text-sm font-medium">
              Speed
            </label>
            <div className="flex items-center justify-between gap-2">
              {NUDGES.slice(0, 2).map(({ change, label }) => (
                <Button
                  key={change}
                  type="button"
                  variant="outline"
                  className="h-11 min-w-11 px-3"
                  aria-label={`Slower by ${Math.abs(change)}`}
                  onClick={() => nudge(change)}
                >
                  {label}
                </Button>
              ))}
              <span className="text-3xl font-bold tabular-nums">{bpm}</span>
              {NUDGES.slice(2).map(({ change, label }) => (
                <Button
                  key={change}
                  type="button"
                  variant="outline"
                  className="h-11 min-w-11 px-3"
                  aria-label={`Faster by ${change}`}
                  onClick={() => nudge(change)}
                >
                  {label}
                </Button>
              ))}
            </div>
            <p className="text-center text-sm text-muted-foreground">
              beats a minute · {tempo.name}, {tempo.gloss}
            </p>
            <input
              id={sliderId}
              type="range"
              min={MIN_BPM}
              max={MAX_BPM}
              value={bpm}
              onChange={(event) => setBpm(Number(event.target.value))}
              className="block h-11 w-full accent-primary"
            />
          </div>
          <Choices label="Beats in a bar" value={beats} options={BEATS} onChange={setBeats} />
          <Choices label="Silent bars" value={drop} options={DROPS} onChange={setDrop} />
          <p className="text-sm text-muted-foreground">On a silent bar the click and the beat row stop, so you keep time alone.</p>
        </div>
      </section>
      <p className="text-sm text-muted-foreground">Start slowly. Raise the speed only when you can play it cleanly.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
