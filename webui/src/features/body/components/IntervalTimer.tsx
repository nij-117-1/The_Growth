"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { ChevronDown, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { localDayKey } from "../../tools/food-diary/lib/days";
import { createTimer, displaySeconds, formatClock, minutesForLog, pauseTimer, resetTimer, settleTimer, startTimer, viewTimer, type TimerState } from "../../practice/practice-log/lib/timer";
import { addMoveAction } from "../actions";
import { useKeepAwake } from "../hooks/use-keep-awake";
import { PRESETS, type BodyPreset } from "../lib/presets";
import { moveForRound, roundStates, routineSummary } from "../lib/timer-view";

/** A short tone made in the browser, so no sound file is needed. */
function beep(context: AudioContext | null, high: boolean) {
  if (!context) return;
  const tone = context.createOscillator();
  const gain = context.createGain();
  tone.frequency.value = high ? 880 : 520;
  gain.gain.value = 0.2;
  tone.connect(gain).connect(context.destination);
  tone.start();
  tone.stop(context.currentTime + 0.25);
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: routines sit in a side column on desktop, each with a one-line summary (wrapped buttons on phones); a round row and the next move show in every work and rest phase; the full move list is one tap away; the screen stays on while the timer runs; saving shows progress and links to Body.
export function IntervalTimer({ initialId }: { initialId: string }) {
  const [preset, setPreset] = useState<BodyPreset>(PRESETS.find((item) => item.id === initialId) ?? PRESETS[0]);
  const [state, setState] = useState<TimerState>(() => createTimer(preset.config));
  const [now, setNow] = useState(0);
  const [sound, setSound] = useState(true);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [logged, setLogged] = useState(false);
  const [pending, startTransition] = useTransition();
  const audio = useRef<AudioContext | null>(null);
  const segment = useRef("");

  const view = viewTimer(state, now);
  const running = state.status === "running";
  const finished = view.status === "finished";
  const resting = view.phase === "rest";
  const move = moveForRound(preset, view.round);
  const nextMove = !finished && view.round < view.rounds ? moveForRound(preset, view.round + 1) : null;
  // The move being done now, for the list. None during a rest or after the last round.
  const currentIndex = finished || resting ? -1 : (view.round - 1) % preset.moves.length;

  useKeepAwake(running);

  useEffect(() => {
    if (state.status !== "running") return;
    const tick = setInterval(() => {
      const time = Date.now();
      setNow(time);
      setState((current) => settleTimer(current, time));
    }, 250);
    return () => clearInterval(tick);
  }, [state.status]);

  useEffect(() => {
    const key = `${view.segmentIndex}:${view.status === "finished"}`;
    if (sound && segment.current && segment.current !== key && view.status !== "idle") beep(audio.current, view.phase === "work");
    segment.current = key;
  }, [view.segmentIndex, view.status, view.phase, sound]);

  useEffect(() => () => void audio.current?.close(), []);

  function choose(next: BodyPreset) {
    setPreset(next);
    setState(createTimer(next.config));
    setMessage(null);
    setLogged(false);
  }

  function toggle() {
    // Browsers only allow sound after a tap.
    audio.current ??= typeof AudioContext === "undefined" ? null : new AudioContext();
    void audio.current?.resume();
    const time = Date.now();
    setNow(time);
    setState(running ? pauseTimer(state, time) : startTimer(state, time));
  }

  function save() {
    startTransition(async () => {
      try {
        const result = await addMoveAction({ date: localDayKey(new Date()), kind: preset.kind, minutes: minutesForLog(view.elapsedMs) });
        setLogged(result.ok);
        setMessage(result.ok ? { ok: true, text: "Added to your movement and today's body log." } : { ok: false, text: result.error });
      } catch {
        setMessage({ ok: false, text: "Could not reach the server. Please try again." });
      }
    });
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Timers</h1>
        <Button asChild variant="ghost" className="min-h-11"><Link href="/personal/body">Back to Body</Link></Button>
      </header>
      <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start">
        <div role="group" aria-labelledby="timer-routines-label" className="space-y-2">
          <p id="timer-routines-label" className="text-sm font-medium text-muted-foreground">Choose a routine</p>
          <div className="flex flex-wrap gap-2 lg:flex-col lg:flex-nowrap">
            {PRESETS.map((item) => {
              const active = item.id === preset.id;
              return (
                <Button
                  key={item.id}
                  variant={active ? "default" : "outline"}
                  aria-label={item.label}
                  aria-pressed={active}
                  aria-describedby={`${item.id}-summary`}
                  className="h-auto min-h-11 flex-col items-start gap-0.5 whitespace-normal py-2 text-left lg:w-full"
                  disabled={running}
                  onClick={() => choose(item)}
                >
                  <span>{item.label}</span>
                  <span id={`${item.id}-summary`} className={cn("hidden text-xs font-normal lg:block", active ? "text-primary-foreground" : "text-muted-foreground")}>
                    {routineSummary(item)}
                  </span>
                </Button>
              );
            })}
          </div>
          {running && <p className="text-xs text-muted-foreground">Reset the timer to choose another routine.</p>}
        </div>

        <section aria-label="Timer" className="space-y-4 rounded-xl border bg-card p-6 text-center">
          <p role="status" className="text-lg font-semibold">
            {finished ? "Done. Well done." : resting ? "Rest" : move}
          </p>
          {nextMove && (resting || nextMove !== move) && <p className="text-sm text-muted-foreground">Next: {nextMove}</p>}
          <p className="text-6xl font-bold tabular-nums sm:text-7xl">{formatClock(displaySeconds(view.segmentRemainingMs))}</p>
          {view.rounds <= 12 && (
            <div aria-hidden="true" className="flex flex-wrap justify-center gap-1.5">
              {roundStates(view.rounds, view.round, resting, finished).map((rs, index) => (
                <span
                  key={index}
                  className={cn("h-2 w-6 rounded-full", rs === "done" && "bg-primary", rs === "current" && "bg-primary/50 ring-2 ring-primary", rs === "upcoming" && "bg-muted")}
                />
              ))}
            </div>
          )}
          <p className="text-sm text-muted-foreground">Round {view.round} of {view.rounds} · {formatClock(displaySeconds(view.totalRemainingMs))} left</p>
          <div className="flex flex-wrap justify-center gap-2">
            {!finished && (
              <Button size="lg" className="min-h-12 min-w-32 gap-2" onClick={toggle}>
                {running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                {running ? "Pause" : state.status === "paused" ? "Resume" : "Start"}
              </Button>
            )}
            <Button variant="outline" size="lg" className="min-h-12 gap-2" onClick={() => { setState(resetTimer(state)); setLogged(false); setMessage(null); }}>
              <RotateCcw aria-hidden="true" />
              Reset
            </Button>
            <Button variant="ghost" size="lg" className="size-12" aria-label={sound ? "Turn sound off" : "Turn sound on"} onClick={() => setSound(!sound)}>
              {sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
            </Button>
          </div>
          {running && <p className="text-xs text-muted-foreground">The screen stays on while this runs, where your browser allows.</p>}
          {(finished || (state.status === "paused" && view.elapsedMs >= 60_000)) && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button variant="secondary" className="min-h-11" disabled={pending || logged} onClick={save}>
                {logged ? "Saved" : pending ? "Saving…" : `Save ${minutesForLog(view.elapsedMs)} min to my log`}
              </Button>
              {logged && <Button asChild variant="ghost" className="min-h-11"><Link href="/personal/body">Open Body</Link></Button>}
            </div>
          )}
          {message && <p role={message.ok ? "status" : "alert"} className="text-sm">{message.text}</p>}
          <p className="text-sm text-muted-foreground">{preset.note} Stop for chest pain, faintness or sharp pain.</p>
          <details className="group rounded-lg border p-3 text-left text-sm">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-medium">
              Moves in this routine ({preset.moves.length})
              <ChevronDown aria-hidden="true" className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
            </summary>
            <ol className="list-decimal space-y-1 pl-5 pt-1">
              {preset.moves.map((name, index) => (
                <li key={`${index}-${name}`} aria-current={index === currentIndex ? "step" : undefined} className={index === currentIndex ? "font-semibold" : undefined}>
                  {name}
                  {index === currentIndex && <span className="ml-2 text-xs text-primary">now</span>}
                </li>
              ))}
            </ol>
          </details>
        </section>
      </div>
    </div>
  );
}
