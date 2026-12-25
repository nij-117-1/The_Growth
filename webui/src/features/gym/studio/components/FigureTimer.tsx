"use client";
/** Timed gesture drawing with stick-figure poses or your own reference pictures (kept in the browser). */
import { useEffect, useRef, useState } from "react";
import { Pause, Play, SkipForward, Square, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clock, randomPose, type Pose } from "../lib/pose";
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

export function FigureTimer({ history }: { history: History }) {
  const audio = useAudio();
  const results = useResults(history);
  const [seconds, setSeconds] = useState<number>(60);
  const [total, setTotal] = useState<number>(5);
  const [images, setImages] = useState<string[]>([]);
  const [sound, setSound] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [done, setDone] = useState(0);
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

  const advance = () => {
    if (!session) return;
    chime();
    if (session.number >= total) {
      setDone(total);
      setSession(null);
      results.save({ activity: "figure", correct: total, total });
    } else show(session.number + 1);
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

  if (session) {
    const image = images.length ? images[(session.number - 1) % images.length] : null;
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p role="status" className="text-sm font-medium">
            Pose {session.number} of {total}
            {session.running ? "" : " (paused)"}
          </p>
          <p role="timer" aria-label="Time left" className="text-3xl font-bold tabular-nums">
            {clock(session.left)}
          </p>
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
            className="h-11 sm:h-11"
            onClick={() => {
              if (session.running) return setSession({ ...session, running: false });
              deadline.current = Date.now() + session.left * 1000;
              setSession({ ...session, running: true });
            }}
          >
            {session.running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            {session.running ? "Pause" : "Resume"}
          </Button>
          <Button variant="outline" className="h-11 sm:h-11" onClick={advance}>
            <SkipForward aria-hidden="true" /> Next pose
          </Button>
          <Button variant="ghost" className="h-11 sm:h-11" onClick={() => setSession(null)}>
            <Square aria-hidden="true" /> Stop
          </Button>
          <Button variant="ghost" className="h-11 sm:h-11" aria-pressed={sound} onClick={() => setSound(!sound)}>
            {sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />} Chime
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {done > 0 && (
        <p role="status" className="rounded-xl border bg-card p-4 font-medium">
          Done: {done} poses drawn. Circle the line you like best, then go again.
        </p>
      )}
      <Choices label="Time for each pose" value={seconds} options={TIMES} onChange={setSeconds} />
      <Choices label="Number of poses" value={total} options={COUNTS} onChange={setTotal} />
      <label className="block space-y-1 text-sm font-medium">
        Use your own pictures (optional)
        <Input type="file" accept="image/*" multiple className="h-11" onChange={(event) => setImages([...(event.target.files ?? [])].map((file) => URL.createObjectURL(file)))} />
        <span className="block text-xs font-normal text-muted-foreground">They stay on this device. Without pictures you get stick-figure poses.</span>
      </label>
      <Button
        className="h-11 sm:h-11"
        onClick={() => {
          setDone(0);
          chime();
          show(1);
        }}
      >
        <Play aria-hidden="true" /> Start drawing
      </Button>
      {results.failed && <p role="alert" className="text-sm text-destructive">That session was not saved.</p>}
    </div>
  );
}
