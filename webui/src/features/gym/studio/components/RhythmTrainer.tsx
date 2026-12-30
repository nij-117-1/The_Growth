"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: a three-step strip above the grid; after each try every clap is marked on the grid (on time, early, late, missed, and extra taps); the score comes with next actions (try again, new rhythm, move up a level at 85 or more); recent scores are bars, not one line of text. Sounds, levels, speeds, scoring and saved results are unchanged.
/** Hear a one-bar rhythm, tap it back, see how close you were. Nothing leaves the browser. */
import { useEffect, useRef, useState } from "react";
import { Music, Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/features/common/components/states";
import { PATTERNS, SLOTS, barSeconds, describePattern, hitWindow, onsetTimes, scoreTaps, type Pattern, type TapScore } from "../lib/rhythm";
import { recentScores, slotMarks, suggestNext, type ClapMark } from "../lib/rhythm-feedback";
import { rowsFor, weekTrend } from "../lib/results";
import { tone, useAudio } from "./audio";
import { Choices } from "./Choices";
import { useResults, type History } from "./results";

const LEVELS = ["Easy", "Medium", "Hard"] as const;
const SPEEDS = [
  { value: 70, label: "Slow" },
  { value: 90, label: "Medium" },
  { value: 115, label: "Fast" },
] as const;
const STEPS = ["Listen", "Tap it back", "See your score"] as const;

/** How each clap looks after a try. The symbol is also the text cue, so colour is not the only signal. */
const CLAP: Record<ClapMark, { symbol: string; label: string; fill: string }> = {
  on: { symbol: "✓", label: "on time", fill: "bg-primary text-primary-foreground" },
  early: { symbol: "←", label: "early", fill: "border-2 border-primary bg-accent text-accent-foreground" },
  late: { symbol: "→", label: "late", fill: "border-2 border-primary bg-accent text-accent-foreground" },
  missed: { symbol: "✕", label: "missed", fill: "border-2 border-destructive bg-destructive/10 text-destructive" },
};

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
  /** The taps of the try in `result`, in seconds from the first beat of the bar. */
  const [tried, setTried] = useState<number[]>([]);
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
    setTried([]);
    setCount(0);
    setPhase(mode);
    const margin = hitWindow(onsetTimes(pattern.slots, bpm)) + 0.1;
    const end = bar + barSeconds(bpm) + (mode === "tap" ? margin : 0);
    timer.current = window.setTimeout(() => {
      setPhase("idle");
      if (mode !== "tap") return;
      const scored = scoreTaps(onsetTimes(pattern.slots, bpm), taps.current);
      setResult(scored);
      setTried([...taps.current]);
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
    setTried([]);
  };

  const moveUp = (nextLevel: Pattern["level"]) => {
    setLevel(nextLevel);
    setShown(nextLevel === "Easy");
    pick(nextLevel);
  };

  const busy = phase !== "idle";
  const checked = result !== null;
  // Without a try, every clap is "missed" here; the grid only uses these marks once `checked`.
  const marks = slotMarks(pattern.slots, bpm, tried);
  const missed = checked ? marks.flatMap((cell, slot) => (cell.mark === "missed" ? [slot] : [])) : [];
  const next = result ? suggestNext(pattern.level, result.score) : null;
  const prefix = `rhythm.${level}`;
  const scores = recentScores(results.rows, prefix);
  const trend = weekTrend(rowsFor(results.rows, prefix), results.today);
  const trendText = results.unread
    ? "Your earlier results could not be loaded."
    : trend.now === null
      ? trend.before === null
        ? null
        : `Nothing yet this week. The week before: ${trend.before}%.`
      : `Last 7 days: ${trend.now}%.${trend.before === null ? "" : ` The 7 days before: ${trend.before}%.`}`;
  const activeStep = phase === "listen" ? 0 : phase === "tap" ? 1 : checked ? 2 : 0;

  return (
    <div className="space-y-4">
      <ol aria-label="How a round works" className="grid grid-cols-3 gap-2 text-center text-xs sm:text-sm">
        {STEPS.map((label, index) => (
          <li
            key={label}
            aria-current={index === activeStep ? "step" : undefined}
            className={`rounded-lg border px-2 py-2 ${index === activeStep ? "border-primary bg-primary/10 font-semibold text-foreground" : "bg-card text-muted-foreground"}`}
          >
            {index + 1}. {label}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-4">
        <Choices label="Level" value={level} disabled={busy} options={LEVELS.map((value) => ({ value, label: value }))} onChange={(value) => { setLevel(value); setShown(value === "Easy"); pick(value); }} />
        <Choices label="Speed" value={bpm} disabled={busy} options={SPEEDS} onChange={(value) => { setBpm(value); setResult(null); setTried([]); }} />
      </div>
      <section aria-label="Rhythm" className="space-y-4 rounded-xl border bg-card p-4">
        {shown || checked ? (
          <>
            <div aria-hidden="true" className="flex gap-0.5">
              {marks.map((cell, slot) => {
                const clap = checked && cell.mark ? CLAP[cell.mark] : null;
                const fill = clap ? clap.fill : cell.sounds ? "bg-primary" : "bg-muted";
                return (
                  <span key={slot} className={`flex min-w-0 flex-1 flex-col items-center gap-1 ${slot % 4 === 0 && slot ? "ml-1.5" : ""}`}>
                    <span className={`flex h-10 w-full items-center justify-center rounded text-sm font-bold ${fill}`}>{clap?.symbol}</span>
                    <span className="text-xs text-muted-foreground">
                      {checked && cell.extra > 0 ? <span className="font-bold text-foreground">{cell.extra > 1 ? `+${cell.extra}` : "+"}</span> : slot % 4 === 0 ? slot / 4 + 1 : "·"}
                    </span>
                  </span>
                );
              })}
            </div>
            {checked ? (
              <ul aria-label="Key to the grid" className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {(["on", "early", "late", "missed"] as const).map((key) => (
                  <li key={key}>
                    <span className="font-bold text-foreground">{CLAP[key].symbol}</span> {CLAP[key].label}
                  </li>
                ))}
                <li>
                  <span className="font-bold text-foreground">+</span> extra tap
                </li>
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Claps on: {describePattern(pattern.slots)}</p>
            )}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">The pattern is hidden. Listen, then tap what you heard. It appears after your try.</p>
        )}
        <p role="status" className="text-sm font-medium">
          {phase === "listen" ? "Listen: 4 clicks, then the rhythm." : phase === "tap" ? "4 clicks, then your turn." : ""}
          {result &&
            `${result.score} out of 100. ${result.hits} hit, ${result.missed} missed, ${result.extra} extra.${
              Math.abs(result.offsetMs) >= 40 ? ` You tend to be ${result.offsetMs > 0 ? "late" : "early"} (about ${Math.abs(result.offsetMs)} ms).` : ""
            }`}
        </p>
        {result && (
          <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
            <span aria-hidden="true" className="text-4xl font-bold tabular-nums">{result.score}</span>
            <span className="text-sm text-muted-foreground">out of 100</span>
            {missed.length > 0 && <span className="w-full text-sm">Missed: {describePattern(missed)}.</span>}
          </div>
        )}
        <Button variant="ghost" className="h-11" aria-pressed={shown} disabled={busy} onClick={() => setShown(!shown)}>
          {shown ? "Hide pattern" : "Show pattern"}
        </Button>
        <div className="flex flex-wrap gap-2">
          {busy ? (
            <Button variant="outline" className="h-11" onClick={stop}>
              <Square aria-hidden="true" /> Stop
            </Button>
          ) : (
            <>
              <Button variant="outline" className="h-11" onClick={() => run("listen")}>
                <Play aria-hidden="true" /> Listen
              </Button>
              <Button className="h-11" onClick={() => run("tap")}>
                {checked ? "Tap it back again" : "Tap it back"}
              </Button>
              <Button variant="ghost" className="h-11" onClick={() => pick(level, pattern)}>
                New rhythm
              </Button>
              {next && (
                <Button variant="outline" className="h-11" onClick={() => moveUp(next)}>
                  Move up to {next}
                </Button>
              )}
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
        {checked && <p className="text-xs text-muted-foreground">Wireless headphones add delay, which can make you look late.</p>}
      </section>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <section aria-label="Your recent tries" className="space-y-3 rounded-xl border bg-card p-4">
        {scores.length === 0 && trendText === null ? (
          <EmptyState icon={Music} title="Your first try sets the starting point">
            Example: if 3 of 4 claps land on time, the score is 75.
          </EmptyState>
        ) : (
          <>
            {trendText && <p className="text-sm text-muted-foreground">{trendText}</p>}
            {scores.length > 0 && (
              <ol aria-label={`Last ${scores.length} scores at ${level}, oldest first`} className="flex h-24 items-end gap-2">
                {scores.map((score, index) => (
                  <li key={index} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-xs tabular-nums">{score}</span>
                    <span aria-hidden="true" className="w-6 rounded-t bg-primary sm:w-8" style={{ height: `${Math.max(4, score * 0.6)}px` }} />
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
        {results.failed && (
          <p role="alert" className="text-sm text-destructive">
            Your last result was not saved. You can keep practising.
          </p>
        )}
      </section>
    </div>
  );
}
