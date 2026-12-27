"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { localDayKey } from "../../tools/food-diary/lib/days";
import { createTimer, displaySeconds, formatClock, minutesForLog, pauseTimer, resetTimer, settleTimer, startTimer, viewTimer, type TimerState } from "../../practice/practice-log/lib/timer";
import { addMoveAction } from "../actions";
import { PRESETS, type BodyPreset } from "../lib/presets";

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
  const move = preset.moves[(view.round - 1) % preset.moves.length];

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
    setState(state.status === "running" ? pauseTimer(state, time) : startTimer(state, time));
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

  const resting = view.phase === "rest";
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Timers</h1>
        <Button asChild variant="ghost" className="min-h-11"><Link href="/wellbeing/body">Back to Body</Link></Button>
      </header>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((item) => (
          <Button key={item.id} variant={item.id === preset.id ? "default" : "outline"} aria-pressed={item.id === preset.id} className="min-h-11" disabled={state.status === "running"} onClick={() => choose(item)}>
            {item.label}
          </Button>
        ))}
      </div>
      <section className="space-y-4 rounded-xl border bg-card p-6 text-center">
        <p role="status" className="text-lg font-semibold">
          {view.status === "finished" ? "Done. Well done." : resting ? `Rest. Next: ${preset.moves[view.round % preset.moves.length]}` : move}
        </p>
        <p className="text-6xl font-bold tabular-nums sm:text-7xl">{formatClock(displaySeconds(view.segmentRemainingMs))}</p>
        <p className="text-sm text-muted-foreground">Round {view.round} of {view.rounds} · {formatClock(displaySeconds(view.totalRemainingMs))} left</p>
        <div className="flex flex-wrap justify-center gap-2">
          {view.status !== "finished" && (
            <Button size="lg" className="min-h-12 min-w-32 gap-2" onClick={toggle}>
              {state.status === "running" ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
              {state.status === "running" ? "Pause" : state.status === "paused" ? "Resume" : "Start"}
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
        {(view.status === "finished" || (state.status === "paused" && view.elapsedMs >= 60_000)) && (
          <Button variant="secondary" className="min-h-11" disabled={pending || logged} onClick={save}>
            {logged ? "Saved" : `Save ${minutesForLog(view.elapsedMs)} min to my log`}
          </Button>
        )}
        {message && <p role={message.ok ? "status" : "alert"} className="text-sm">{message.text}</p>}
        <p className="text-sm text-muted-foreground">{preset.note} Stop for chest pain, faintness or sharp pain.</p>
      </section>
    </div>
  );
}
