"use client";
/** A steady click, with optional silent bars so you have to keep time yourself. */
import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { tone, useAudio } from "./audio";
import { Choices } from "./Choices";

const BEATS = [2, 3, 4, 6].map((value) => ({ value, label: String(value) }));
const DROPS = [
  { value: 0, label: "Never" },
  { value: 4, label: "Every 4th bar" },
  { value: 2, label: "Every 2nd bar" },
] as const;

export function Metronome() {
  const audio = useAudio();
  const [bpm, setBpm] = useState(80);
  const [beats, setBeats] = useState(4);
  const [drop, setDrop] = useState<number>(0);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const settings = useRef({ bpm, beats, drop });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    settings.current = { bpm, beats, drop };
  }, [bpm, beats, drop]);
  useEffect(() => () => window.clearInterval(timer.current), []);

  const stop = () => {
    window.clearInterval(timer.current);
    setRunning(false);
  };

  const start = () => {
    const context = audio();
    if (!context) return setError("This browser cannot play sound.");
    let beat = 0;
    let next = context.currentTime + 0.1;
    // Schedule a little ahead on the audio clock, so timer jitter is not heard.
    const schedule = () => {
      // After the tab slept, carry on from now instead of playing the missed clicks at once.
      next = Math.max(next, context.currentTime);
      while (next < context.currentTime + 0.15) {
        const now = settings.current;
        const bar = Math.floor(beat / now.beats);
        const silent = now.drop > 0 && bar % now.drop === now.drop - 1;
        if (!silent) tone(context, beat % now.beats === 0 ? 1500 : 1000, next, 0.05, 0.3);
        next += 60 / now.bpm;
        beat += 1;
      }
    };
    schedule();
    timer.current = window.setInterval(schedule, 25);
    setRunning(true);
  };

  return (
    <div className="space-y-4">
      <section aria-label="Metronome" className="space-y-4 rounded-xl border bg-card p-4">
        <label className="block text-sm font-medium">
          Speed: <span className="text-2xl font-bold tabular-nums">{bpm}</span> beats a minute
          <input type="range" min={40} max={208} value={bpm} onChange={(event) => setBpm(Number(event.target.value))} className="block h-11 w-full accent-primary" />
        </label>
        <Choices label="Beats in a bar" value={beats} options={BEATS} onChange={setBeats} />
        <Choices label="Silent bars" value={drop} options={DROPS} onChange={setDrop} />
        <Button className="h-11 sm:h-11" onClick={running ? stop : start}>
          {running ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
          {running ? "Stop" : "Start"}
        </Button>
      </section>
      <p className="text-sm text-muted-foreground">Start slowly. Raise the speed only when you can play it cleanly.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
