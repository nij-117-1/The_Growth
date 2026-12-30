"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the plan is stated in words above Start, the week's sessions sit under it, the drawing stage has a progress strip and a time bar, Stop saves the poses already drawn, and the finished card offers Draw again in one tap.
/** Timed gesture drawing with stick-figure poses or your own reference pictures (kept in the browser). */
import { useEffect, useRef, useState } from "react";
import { CalendarCheck, Pause, Play, SkipForward, Square, Timer, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/features/common/components/states";
import { clock, randomPose, type Pose } from "../lib/pose";
import { figureSummary, planText } from "../lib/figure-session";
import { tone, useAudio } from "./audio";
import { Choices } from "./Choices";
import { useResults, type History } from "./results";

const TIMES = [
  { value: 30, label: "30 sec" },
  { value: 60, label: "1 min" },
  { value: 120, label: "2 min" },
  { value: 300, label: "5 min" },
] as const;
const COUNTS = [
  { value: 5, label: "5" },
  { value: 10, label: "10" },
  { value: 20, label: "20" },
] as const;

interface Session {
  number: number;
  left: number;
  running: boolean;
  pose: Pose;
}

/** How the last session ended: all poses drawn, or stopped early with the poses started saved. */
interface Finished {
  poses: number;
  total: number;
  stopped: boolean;
}

function Figure({ pose }: { pose: Pose }) {
  return (
    <svg viewBox="0 0 240 260" role="img" aria-label="Stick figure pose to draw" className="mx-auto h-[50vh] max-h-[28rem] w-full text-foreground">
      <circle cx={pose.head[0]} cy={pose.head[1]} r="15" fill="none" stroke="currentColor" strokeWidth="6" />
      {pose.limbs.map((limb, i) => (
        <polyline key={i} points={limb.map((point) => point.join(",")).join(" ")} fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

/** One segment per pose: filled when drawn, tinted while on screen, empty when still to come. */
function Progress({ current, total }: { current: number; total: number }) {
  return (
    <ol aria-label="Session progress" className="flex gap-1">
      {Array.from({ length: total }, (_, i) => {
        const n = i + 1;
        const state = n < current ? "drawn" : n === current ? "on screen" : "to come";
        return (
          <li
            key={n}
            aria-current={n === current ? "step" : undefined}
            className={cn("h-2 flex-1 rounded-full", n < current ? "bg-primary" : n === current ? "bg-primary/40" : "bg-muted")}
          >
            <span className="sr-only">
              Pose {n}: {state}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function FigureTimer({ history }: { history: History }) {
  const audio = useAudio();
  const results = useResults(history);
  const [seconds, setSeconds] = useState<number>(60);
  const [total, setTotal] = useState<number>(5);
  const [images, setImages] = useState<string[]>([]);
  const [sound, setSound] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [done, setDone] = useState<Finished | null>(null);
  const deadline = useRef(0);

  // Object URLs are released when replaced and on leaving.
  useEffect(() => () => images.forEach((url) => URL.revokeObjectURL(url)), [images]);

  const chime = () => {
    const context = sound ? audio() : null;
    if (context) tone(context, 880, context.currentTime, 0.3, 0.15);
  };

  const show = (number: number) => {
    deadline.current = Date.now() + seconds * 1000;
    setSession({ number, left: seconds, running: true, pose: randomPose(Math.random) });
  };

  const start = () => {
    setDone(null);
    chime();
    show(1);
  };

  const advance = () => {
    if (!session) return;
    chime();
    if (session.number >= total) {
      setDone({ poses: total, total, stopped: false });
      setSession(null);
      results.save({ activity: "figure", correct: total, total });
    } else show(session.number + 1);
  };

  /** Keeps the poses started so far: a stopped session still counts. */
  const stop = () => {
    if (!session) return;
    const drawn = session.number;
    setDone({ poses: drawn, total, stopped: true });
    setSession(null);
    results.save({ activity: "figure", correct: drawn, total: drawn });
  };

  const running = session?.running ?? false;
  const number = session?.number;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      if (left === 0) advance();
      else setSession((old) => old && { ...old, left });
    }, 250);
    return () => window.clearInterval(id);
    // advance reads only the values listed here, plus settings that are fixed during a session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, number, sound]);

  const summary = figureSummary(results.rows, results.today);

  if (session) {
    const image = images.length ? images[(session.number - 1) % images.length] : null;
    return (
      <div className="space-y-3">
        <div className="flex items-end justify-between gap-2">
          <p role="status" className="text-sm font-medium">
            Pose {session.number} of {total}
            {session.running ? "" : " (paused)"}
          </p>
          <p role="timer" aria-label="Time left" className="text-3xl font-bold tabular-nums">
            {clock(session.left)}
          </p>
        </div>
        <Progress current={session.number} total={total} />
        <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-[width] duration-300 ease-linear motion-reduce:transition-none" style={{ width: `${(session.left / seconds) * 100}%` }} />
        </div>
        <div className="rounded-xl border bg-card p-4">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local object URL
            <img src={image} alt="Your reference picture" className="mx-auto h-[50vh] max-h-[28rem] w-full object-contain" />
          ) : (
            <Figure pose={session.pose} />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              if (session.running) return setSession({ ...session, running: false });
              deadline.current = Date.now() + session.left * 1000;
              setSession({ ...session, running: true });
            }}
          >
            {session.running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            {session.running ? "Pause" : "Resume"}
          </Button>
          <Button variant="outline" onClick={advance}>
            <SkipForward aria-hidden="true" /> Next pose
          </Button>
          <Button variant="ghost" onClick={stop}>
            <Square aria-hidden="true" /> Stop and save
          </Button>
          <Button variant="ghost" aria-pressed={sound} onClick={() => setSound(!sound)}>
            {sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />} Chime
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {done && (
        <div role="status" className="space-y-3 rounded-xl border bg-card p-4">
          <p className="font-medium">{done.stopped ? `Stopped. Saved ${done.poses} of ${done.total} poses.` : `Done: ${done.total} poses drawn.`}</p>
          <p className="text-sm text-muted-foreground">Circle the line you like best, then go again.</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={start}>
              <Play aria-hidden="true" /> Draw again
            </Button>
            <Button variant="outline" onClick={() => setDone(null)}>
              Change settings
            </Button>
          </div>
        </div>
      )}

      <Choices label="Time for each pose" value={seconds} options={TIMES} onChange={setSeconds} />
      <Choices label="Number of poses" value={total} options={COUNTS} onChange={setTotal} />
      <p className="text-sm font-medium">Plan: {planText(seconds, total)}</p>

      <div className="space-y-2">
        <label className="block space-y-1 text-sm font-medium">
          Use your own pictures (optional)
          <Input
            type="file"
            accept="image/*"
            multiple
            className="h-11"
            onChange={(event) => setImages([...(event.target.files ?? [])].map((file) => URL.createObjectURL(file)))}
          />
          <span className="block text-xs font-normal text-muted-foreground">They stay on this device. Without pictures you get stick-figure poses.</span>
        </label>
        {images.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>
              {images.length} {images.length === 1 ? "picture" : "pictures"} loaded. Each pose uses the next one.
            </span>
            <Button variant="ghost" size="sm" onClick={() => setImages([])}>
              Remove pictures
            </Button>
          </div>
        )}
      </div>

      <Button onClick={start}>
        <Play aria-hidden="true" /> Start drawing
      </Button>
      <section aria-label="Your sessions" className="space-y-2">
        {results.unread ? (
          <p className="text-sm text-muted-foreground">Your earlier sessions could not be loaded. You can still draw.</p>
        ) : summary.all.sessions === 0 ? (
          <EmptyState icon={Timer} title="No sessions yet">
            Your first warm-up will show here. Try 5 poses of 1 min: about 5 minutes.
          </EmptyState>
        ) : (
          <p className="flex items-center gap-2 rounded-xl border bg-card p-4 text-sm">
            <CalendarCheck aria-hidden="true" className="size-5 shrink-0 text-primary" />
            <span>
              <span className="font-semibold">This week: {summary.week.sessions} sessions, {summary.week.poses} poses.</span>{" "}
              <span className="text-muted-foreground">All time: {summary.all.sessions} sessions.</span>
            </span>
          </p>
        )}
      </section>

      <p className="hidden text-xs text-muted-foreground sm:block">Stop saves the poses you started. A finished session counts every pose.</p>
      {results.failed && <p role="alert" className="text-sm text-destructive">That session was not saved. You can keep practising.</p>}
    </div>
  );
}
