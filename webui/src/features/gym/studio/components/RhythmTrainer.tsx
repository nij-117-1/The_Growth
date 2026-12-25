"use client";
/** Hear a one-bar rhythm, tap it back, see how close you were. Nothing leaves the browser. */
import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PATTERNS, SLOTS, barSeconds, describePattern, hitWindow, onsetTimes, scoreTaps, type Pattern, type TapScore } from "../lib/rhythm";
import { tone, useAudio } from "./audio";
import { Choices } from "./Choices";
import { ProgressNote, useResults, type History } from "./results";

const LEVELS = ["Easy", "Medium", "Hard"] as const;
const SPEEDS = [
  { value: 70, label: "Slow" },
  { value: 90, label: "Medium" },
  { value: 115, label: "Fast" },
] as const;

export function RhythmTrainer({ history, initialLevel }: { history: History; initialLevel?: string }) {
  const audio = useAudio();
  const results = useResults(history);
  const start = LEVELS.find((value) => value === initialLevel) ?? "Easy";
  const [level, setLevel] = useState<Pattern["level"]>(start);
  // Easy starts with the pattern on screen; harder levels start by ear.
  const [shown, setShown] = useState(start === "Easy");
  const [bpm, setBpm] = useState<number>(70);
  const [pattern, setPattern] = useState<Pattern>(() => PATTERNS.find((item) => item.level === start)!);
  const [phase, setPhase] = useState<"idle" | "listen" | "tap">("idle");
  const [count, setCount] = useState(0);
  const [result, setResult] = useState<TapScore | null>(null);
  const [error, setError] = useState("");
  const sounds = useRef<OscillatorNode[]>([]);
  const timer = useRef<number | undefined>(undefined);
  const taps = useRef<number[]>([]);
  const barStart = useRef(0);
  const padRef = useRef<HTMLButtonElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (phase === "tap") padRef.current?.focus();
  }, [phase]);

  const stop = () => {
    window.clearTimeout(timer.current);
    sounds.current.forEach((sound) => sound.stop());
    sounds.current = [];
    setPhase("idle");
  };

  /** Four count-in clicks, then the bar. While tapping, only soft beat clicks play in the bar. */
  const run = (mode: "listen" | "tap") => {
    const context = audio();
    if (!context) return setError("This browser cannot play sound.");
    stop();
    const beat = 60 / bpm;
    const start = context.currentTime + 0.1;
    const bar = start + beat * 4;
    for (let i = 0; i < 4; i++) sounds.current.push(tone(context, i === 0 ? 1500 : 1000, start + i * beat, 0.06, 0.2));
    if (mode === "listen") onsetTimes(pattern.slots, bpm).forEach((time) => sounds.current.push(tone(context, 440, bar + time, 0.12, 0.35)));
    for (let i = 0; i < 4; i++) sounds.current.push(tone(context, 1000, bar + i * beat, 0.04, 0.05));
    taps.current = [];
    barStart.current = bar;
    setResult(null);
    setCount(0);
    setPhase(mode);
    const margin = hitWindow(onsetTimes(pattern.slots, bpm)) + 0.1;
    const end = bar + barSeconds(bpm) + (mode === "tap" ? margin : 0);
    timer.current = window.setTimeout(() => {
      setPhase("idle");
      if (mode !== "tap") return;
      const scored = scoreTaps(onsetTimes(pattern.slots, bpm), taps.current);
      setResult(scored);
      // A round with no taps is not practice.
      if (taps.current.length) results.save({ activity: `rhythm.${pattern.level}`, correct: scored.score, total: 100 });
    }, (end - context.currentTime) * 1000);
  };

  const tap = () => {
    const context = audio();
    if (phase !== "tap" || !context) return;
    // What you hear lags the audio clock, so take the output delay off the tap time.
    const time = context.currentTime - (context.outputLatency || context.baseLatency || 0) - barStart.current;
    // Taps during the count-in are not counted.
    if (time < -hitWindow(onsetTimes(pattern.slots, bpm))) return;
    taps.current.push(time);
    setCount(taps.current.length);
  };

  const pick = (nextLevel: Pattern["level"], current?: Pattern) => {
    const pool = PATTERNS.filter((item) => item.level === nextLevel);
    const index = current ? pool.indexOf(current) : -1;
    stop();
    setPattern(pool[(index + 1) % pool.length]);
    setResult(null);
  };

  const busy = phase !== "idle";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4">
        <Choices label="Level" value={level} disabled={busy} options={LEVELS.map((value) => ({ value, label: value }))} onChange={(value) => { setLevel(value); setShown(value === "Easy"); pick(value); }} />
        <Choices label="Speed" value={bpm} disabled={busy} options={SPEEDS} onChange={(value) => { setBpm(value); setResult(null); }} />
      </div>
      <section aria-label="Rhythm" className="space-y-4 rounded-xl border bg-card p-4">
        {shown || result ? (
          <>
            <div aria-hidden="true" className="flex gap-0.5">
              {Array.from({ length: SLOTS }, (_, slot) => (
                <span key={slot} className={`flex min-w-0 flex-1 flex-col items-center gap-1 ${slot % 4 === 0 && slot ? "ml-1.5" : ""}`}>
                  <span className={`h-10 w-full rounded ${pattern.slots.includes(slot) ? "bg-primary" : "bg-muted"}`} />
                  <span className="text-xs text-muted-foreground">{slot % 4 === 0 ? slot / 4 + 1 : "·"}</span>
                </span>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">Claps on: {describePattern(pattern.slots)}</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">The pattern is hidden. Listen, then tap what you heard. It appears after your try.</p>
        )}
        <Button variant="ghost" className="h-11 sm:h-11" aria-pressed={shown} disabled={busy} onClick={() => setShown(!shown)}>
          {shown ? "Hide pattern" : "Show pattern"}
        </Button>
        <div className="flex flex-wrap gap-2">
          {busy ? (
            <Button variant="outline" className="h-11 sm:h-11" onClick={stop}>
              <Square aria-hidden="true" /> Stop
            </Button>
          ) : (
            <>
              <Button variant="outline" className="h-11 sm:h-11" onClick={() => run("listen")}>
                <Play aria-hidden="true" /> Listen
              </Button>
              <Button className="h-11 sm:h-11" onClick={() => run("tap")}>
                Tap it back
              </Button>
              <Button variant="ghost" className="h-11 sm:h-11" onClick={() => pick(level, pattern)}>
                New rhythm
              </Button>
            </>
          )}
        </div>
        <button
          ref={padRef}
          type="button"
          disabled={phase !== "tap"}
          className="h-32 w-full touch-manipulation select-none rounded-xl border-2 border-dashed text-lg font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring enabled:border-solid enabled:border-primary enabled:bg-accent disabled:text-muted-foreground"
          onPointerDown={tap}
          onKeyDown={(event) => {
            if (event.key !== " " && event.key !== "Enter") return;
            event.preventDefault();
            if (!event.repeat) tap();
          }}
          onKeyUp={(event) => event.preventDefault()}
          // Assistive technology sends only a click, with no pointer or key event.
          onClick={(event) => event.detail === 0 && tap()}
        >
          {phase === "tap" ? `Tap here (${count})` : "Tap pad"}
        </button>
        <p className="text-xs text-muted-foreground">Press “Tap it back”, wait for 4 clicks, then tap the pad, or press Space.</p>
        <p role="status" className="text-sm font-medium">
          {phase === "listen" ? "Listen: 4 clicks, then the rhythm." : phase === "tap" ? "4 clicks, then your turn." : ""}
          {result &&
            `${result.score} out of 100. ${result.hits} on time, ${result.missed} missed, ${result.extra} extra.${
              Math.abs(result.offsetMs) >= 40 ? ` You tend to be ${result.offsetMs > 0 ? "late" : "early"} (about ${Math.abs(result.offsetMs)} ms).` : ""
            }`}
        </p>
        {result && <p className="text-xs text-muted-foreground">Wireless headphones add delay, which can make you look late.</p>}
      </section>
      <ProgressNote results={results} prefix={`rhythm.${level}`} empty="Tap one rhythm back to set your starting point." />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
