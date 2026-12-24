// src/features/practice/practice-log/components/TimerPanel.tsx
/**
 * Session timer: countdown or interval rounds. All timing comes from the pure state machine in
 * lib/timer.ts, which works from timestamps, so a throttled tab still shows the right time.
 * The 250 ms tick only asks "what time is it now?".
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  TIMER_PRESETS,
  createTimer,
  describeConfig,
  displaySeconds,
  formatClock,
  minutesForLog,
  pauseTimer,
  resetTimer,
  sanitizeConfig,
  settleTimer,
  startTimer,
  viewTimer,
  type TimerConfig,
  type TimerState,
} from "../lib/timer";
import { Field } from "./fields";

const TICK_MS = 250;

/** The only place the clock is read. Called from event handlers and the tick, never during render. */
function clock(): number {
  return Date.now();
}
const DEFAULT_PRESET = TIMER_PRESETS.find((p) => p.id === "int-3x3")!;

interface Props {
  /** Called with the minutes and a note describing the timer, to prefill the log form. */
  onSave: (minutes: number, note: string) => void;
}

interface Cfg {
  rounds: string;
  workMin: string;
  restSec: string;
}

function cfgFrom(config: TimerConfig): Cfg {
  return { rounds: String(config.rounds), workMin: String(config.workSec / 60), restSec: String(config.restSec) };
}

function configOf(cfg: Cfg): TimerConfig {
  return sanitizeConfig({ rounds: Number(cfg.rounds), workSec: Math.round(Number(cfg.workMin) * 60), restSec: Number(cfg.restSec) });
}

export function TimerPanel({ onSave }: Props) {
  const [cfg, setCfg] = useState<Cfg>(() => cfgFrom(DEFAULT_PRESET.config));
  const [timer, setTimer] = useState<TimerState>(() => createTimer(DEFAULT_PRESET.config));
  const [now, setNow] = useState(0);
  const [sound, setSound] = useState(true);
  const [vibrate, setVibrate] = useState(true);
  const audio = useRef<AudioContext | null>(null);
  const lastSegment = useRef(0);
  const cuesRef = useRef({ sound, vibrate });

  useEffect(() => {
    cuesRef.current = { sound, vibrate };
  }, [sound, vibrate]);

  const config = configOf(cfg);
  const idle = timer.status === "idle";
  const view = viewTimer(idle ? createTimer(config) : timer, now);
  const running = timer.status === "running";
  const finished = timer.status === "finished";
  const locked = !idle;

  function cue(kind: "change" | "end") {
    const { sound: wantSound, vibrate: wantVibrate } = cuesRef.current;
    if (wantSound && audio.current) {
      try {
        const ctx = audio.current;
        const beeps = kind === "end" ? 3 : 1;
        for (let i = 0; i < beeps; i++) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.frequency.value = kind === "end" ? 660 : 880;
          gain.gain.value = 0.15;
          osc.connect(gain);
          gain.connect(ctx.destination);
          const at = ctx.currentTime + i * 0.3;
          osc.start(at);
          osc.stop(at + 0.18);
        }
      } catch {
        // Sound is a bonus. The on-screen display still shows every change.
      }
    }
    if (wantVibrate && typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(kind === "end" ? [200, 100, 200, 100, 200] : 250);
    }
  }

  // While running, look at the clock a few times a second and on every return to the tab.
  useEffect(() => {
    if (timer.status !== "running") return;
    let done = false;
    const tick = () => {
      if (done) return;
      const t = clock();
      const v = viewTimer(timer, t);
      setNow(t);
      if (v.status === "finished") {
        done = true;
        cue("end");
        setTimer(settleTimer(timer, t));
        return;
      }
      if (v.segmentIndex !== lastSegment.current) {
        lastSegment.current = v.segmentIndex;
        cue("change");
      }
    };
    const id = window.setInterval(tick, TICK_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      done = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [timer]);

  // A sleeping phone throttles the tick and silences the cues, so hold the screen on while running.
  useEffect(() => {
    if (!running || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let stopped = false;
    const acquire = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock.request("screen").then(
        (l) => {
          if (stopped) void l.release();
          else lock = l;
        },
        () => {}, // Refused (for example low battery). The timer still works.
      );
    };
    acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
    };
  }, [running]);

  function primeAudio() {
    try {
      if (!audio.current) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (Ctor) audio.current = new Ctor();
      }
      void audio.current?.resume();
    } catch {
      audio.current = null;
    }
  }

  function start() {
    primeAudio();
    const t = clock();
    const base = idle ? createTimer(config) : timer;
    if (idle) lastSegment.current = 0;
    setNow(t);
    setTimer(startTimer(base, t));
  }

  function pause() {
    const t = clock();
    setNow(t);
    setTimer(pauseTimer(timer, t));
  }

  function reset() {
    setTimer(resetTimer(timer));
  }

  function choose(preset: TimerConfig) {
    setCfg(cfgFrom(preset));
  }

  const activePreset = TIMER_PRESETS.find((p) => {
    const c = sanitizeConfig(p.config);
    return c.rounds === config.rounds && c.workSec === config.workSec && c.restSec === config.restSec;
  });

  const progress = view.totalMs > 0 ? Math.min(100, (view.elapsedMs / view.totalMs) * 100) : 0;
  const resting = view.phase === "rest" && !finished;
  const phaseLabel = finished ? "Done" : idle ? "Ready" : resting ? "Rest" : "Work";
  const roundLabel = view.rounds > 1 ? `Round ${view.round} of ${view.rounds}` : "";
  const announce = finished
    ? "Timer finished."
    : idle
      ? ""
      : `${phaseLabel}${roundLabel ? `, ${roundLabel.toLowerCase()}` : ""}${timer.status === "paused" ? ", paused" : ""}.`;
  const canSave = !idle && !running && view.elapsedMs >= 1000;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <section
        aria-label="Timer"
        className={cn(
          "rounded-2xl border border-border bg-card p-6 text-center text-card-foreground max-sm:p-4 max-lg:[@media(max-height:500px)]:p-3",
          resting && "border-amber-500/50",
          running && !resting && "border-primary/60",
        )}
      >
        <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">{describeConfig(config)}</p>
        <p
          className={cn(
            "mt-3 text-2xl font-semibold max-lg:[@media(max-height:500px)]:mt-0 max-lg:[@media(max-height:500px)]:text-lg",
            resting ? "text-amber-600 dark:text-amber-400" : finished ? "text-success" : "text-foreground",
          )}
        >
          {phaseLabel}
          {roundLabel && !finished ? <span className="ml-2 text-lg font-normal text-muted-foreground">{roundLabel}</span> : null}
        </p>
        <div role="timer" aria-live="off" aria-label="Time left in this phase" className="my-3 font-mono text-7xl font-bold tabular-nums sm:text-8xl max-lg:[@media(max-height:500px)]:my-0 max-lg:[@media(max-height:500px)]:text-6xl">
          {formatClock(displaySeconds(view.segmentRemainingMs))}
        </div>
        <p className="text-sm text-muted-foreground">
          {finished ? `Total ${formatClock(displaySeconds(view.totalMs))}` : `Total left ${formatClock(displaySeconds(view.totalRemainingMs))}`}
        </p>
        <div className="mx-auto mt-4 h-2 max-w-md overflow-hidden rounded-full bg-muted max-lg:[@media(max-height:500px)]:mt-2" aria-hidden>
          <div className="h-full rounded-full bg-primary transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
        </div>
        <p role="status" className="sr-only">
          {announce}
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-2 max-lg:[@media(max-height:500px)]:mt-3">
          {!finished ? (
            running ? (
              <Button type="button" className="h-12 min-w-32 text-base max-sm:w-full lg:h-10" onClick={pause}>
                <Pause /> Pause
              </Button>
            ) : (
              <Button type="button" className="h-12 min-w-32 text-base max-sm:w-full lg:h-10" onClick={start}>
                <Play /> {idle ? "Start" : "Resume"}
              </Button>
            )
          ) : null}
          {canSave ? (
            <Button
              type="button"
              variant={finished ? "default" : "outline"}
              className="h-12 text-base max-sm:flex-1 lg:h-10"
              onClick={() => onSave(minutesForLog(view.elapsedMs), `Timer: ${describeConfig(config)}.`)}
            >
              <Save /> Save as session
            </Button>
          ) : null}
          {!idle ? (
            <Button type="button" variant="outline" className="h-12 max-sm:flex-1 lg:h-10" onClick={reset}>
              <RotateCcw /> Reset
            </Button>
          ) : null}
        </div>
        {canSave ? (
          <p className="mt-2 text-xs text-muted-foreground">Saves {minutesForLog(view.elapsedMs)} min to the log form. You can change it before saving.</p>
        ) : null}
      </section>

      <section aria-label="Timer settings" className="space-y-4">
        <fieldset disabled={locked} className="space-y-3">
          <legend className="text-sm font-medium">Presets</legend>
          <div className="flex flex-wrap gap-2">
            {TIMER_PRESETS.map((p) => (
              <Button
                key={p.id}
                type="button"
                variant={activePreset?.id === p.id ? "default" : "outline"}
                aria-pressed={activePreset?.id === p.id}
                className="h-11 lg:h-8"
                onClick={() => choose(p.config)}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </fieldset>

        <details className="rounded-lg border border-border px-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">Custom rounds and rest</summary>
        <fieldset disabled={locked} className="space-y-3 pb-3">
          <legend className="sr-only">Custom</legend>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Rounds" htmlFor="pl-rounds">
              <Input id="pl-rounds" className="md:max-lg:h-11 md:max-lg:text-base" type="number" inputMode="numeric" min={1} max={99} value={cfg.rounds} onChange={(e) => setCfg({ ...cfg, rounds: e.target.value })} />
            </Field>
            <Field label="Round (min)" htmlFor="pl-work">
              <Input id="pl-work" className="md:max-lg:h-11 md:max-lg:text-base" type="number" inputMode="decimal" min={0.5} step={0.5} value={cfg.workMin} onChange={(e) => setCfg({ ...cfg, workMin: e.target.value })} />
            </Field>
            <Field label="Rest (sec)" htmlFor="pl-rest">
              <Input id="pl-rest" className="md:max-lg:h-11 md:max-lg:text-base" type="number" inputMode="numeric" min={0} step={5} value={cfg.restSec} onChange={(e) => setCfg({ ...cfg, restSec: e.target.value })} />
            </Field>
          </div>
          <p className="text-xs text-muted-foreground">One round with no rest is a plain countdown. Settings lock while the timer is in use; press Reset to change them.</p>
        </fieldset>
        </details>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Cues</legend>
          <label className="flex min-h-11 items-center gap-3 text-sm lg:min-h-8">
            <input type="checkbox" className="size-5 accent-primary" checked={sound} onChange={(e) => setSound(e.target.checked)} />
            Beep at each round change and at the end
          </label>
          <label className="flex min-h-11 items-center gap-3 text-sm lg:min-h-8">
            <input type="checkbox" className="size-5 accent-primary" checked={vibrate} onChange={(e) => setVibrate(e.target.checked)} />
            Vibrate where the device supports it
          </label>
          <p className="text-xs text-muted-foreground">The screen always shows the phase and round, and a screen reader hears each change. While the timer runs, the screen is kept awake where the browser allows it.</p>
        </fieldset>
      </section>
    </div>
  );
}
