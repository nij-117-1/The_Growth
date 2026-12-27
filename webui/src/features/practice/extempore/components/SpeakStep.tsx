"use client";
/** Step 2: the topic stays on screen, optional thinking time counts down, then you speak and it records. */
import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRecorder } from "../../speech-rehearsal/hooks/useRecorder";
import { formatSeconds } from "../../speech-rehearsal/lib/analyse";
import type { Topic } from "../lib/take";

interface Props {
  topic: Topic;
  minutes: number;
  prep: number;
  onDone: (blob: Blob, seconds: number) => void;
  onBack: () => void;
}

export function SpeakStep({ topic, minutes, prep, onDone, onBack }: Props) {
  const target = minutes * 60;
  /** Seconds of thinking time left. Zero means you can start. */
  const [prepLeft, setPrepLeft] = useState(prep);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef(0);
  // The recorder stops by itself a minute after the set time, so a forgotten mic cannot run on.
  const recording = useRecorder(target + 60, onDone);
  const live = recording.state === "recording";
  const preparing = prepLeft > 0 && !live;

  useEffect(() => {
    if (prepLeft <= 0) return;
    const id = window.setTimeout(() => setPrepLeft((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(id);
  }, [prepLeft]);

  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 250);
    return () => window.clearInterval(id);
  }, [live]);

  const begin = () => {
    startedAt.current = Date.now();
    setElapsed(0);
    void recording.start();
  };

  const status = live
    ? elapsed >= target
      ? "Past your time. Finish your last point, then stop."
      : "Recording. Speak to one person in the room."
    : preparing
      ? `Thinking time: ${prepLeft} second${prepLeft === 1 ? "" : "s"} left. Plan your first sentence.`
      : "Ready when you are.";

  return (
    <div className="space-y-6">
      <div className="space-y-2 rounded-xl border bg-background p-5">
        <p className="text-sm text-muted-foreground">Your topic{topic.source === "ai" && " · AI-generated"}</p>
        <h2 className="text-xl font-semibold leading-snug">{topic.text}</h2>
        {topic.angle && <p className="text-sm text-muted-foreground">A way in: {topic.angle}</p>}
      </div>

      <div className="flex flex-col items-center gap-3 py-2 text-center">
        <output className="text-4xl font-semibold tabular-nums" aria-label="Time">
          {live ? formatSeconds(elapsed) : preparing ? formatSeconds(prepLeft) : formatSeconds(0)}
          <span className="text-lg font-normal text-muted-foreground"> / {formatSeconds(target)}</span>
        </output>
        {live && (
          <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Time spoken" aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(elapsed, target)}>
            <div className="h-full bg-primary transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${Math.min(100, (elapsed / target) * 100)}%` }} />
          </div>
        )}
        <p role="status" className="text-sm text-muted-foreground">{status}</p>

        <div className="flex flex-wrap justify-center gap-2 pt-2">
          {preparing && (
            <Button variant="outline" className="h-12 px-6" onClick={() => setPrepLeft(0)}>Start speaking now</Button>
          )}
          {!preparing && (
            <Button className="h-12 px-6" variant={live ? "destructive" : "default"} disabled={recording.state === "starting"} onClick={live ? recording.stop : begin}>
              {live ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
              {live ? "Stop" : recording.state === "starting" ? "Waiting for the microphone…" : "Start recording"}
            </Button>
          )}
        </div>
        {!live && (
          <Button variant="ghost" className="h-11" onClick={onBack}>Back to the topic</Button>
        )}
        {recording.error && <p role="alert" className="text-sm text-destructive">{recording.error}</p>}
      </div>
    </div>
  );
}
