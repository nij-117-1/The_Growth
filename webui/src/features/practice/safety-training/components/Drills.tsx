/** Scene questions and a CPR rhythm beat for a cushion. Nothing is scored or saved. */
"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SCENES, type Scene } from "../lib/scenes";

const BEAT_PER_MINUTE = 110;
const TOPICS = ["Staying safe", "Water", "First aid"] as const;

function SceneCard({ scene, index }: { scene: Scene; index: number }) {
  const [chosen, setChosen] = useState<string | null>(null);
  // Rotated by position so the safe answer is not always first.
  const options = [...scene.options.slice(index % 3), ...scene.options.slice(0, index % 3)];
  return (
    <fieldset className="space-y-2 rounded-xl border border-border bg-card p-3">
      <legend className="sr-only">{scene.question}</legend>
      <p className="text-sm font-medium">{scene.question}</p>
      {options.map((option) => (
        <Button key={option} type="button" variant={chosen === option ? "secondary" : "outline"} aria-pressed={chosen === option} className="h-auto min-h-11 w-full justify-start whitespace-normal text-left" onClick={() => setChosen(option)}>
          {option}
        </Button>
      ))}
      {chosen ? (
        <p role="status" className="text-sm">
          {chosen === scene.options[0] ? "Yes. " : `Safer: ${scene.options[0]}. `}
          {scene.why}
        </p>
      ) : null}
    </fieldset>
  );
}

function Beat() {
  const [count, setCount] = useState(0);
  const [running, setRunning] = useState(false);
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setCount((c) => c + 1);
      const ctx = audio.current;
      if (!ctx) return;
      const tone = ctx.createOscillator();
      tone.connect(ctx.destination);
      tone.start();
      tone.stop(ctx.currentTime + 0.05);
    }, 60000 / BEAT_PER_MINUTE);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => () => void audio.current?.close(), []);

  return (
    <section className="space-y-2 rounded-xl border border-border bg-card p-3 text-sm">
      <h3 className="font-semibold">Compression rhythm, {BEAT_PER_MINUTE} a minute</h3>
      <p>Tap a firm cushion in time. Never practise on a person. This teaches rhythm only, not depth or hand position.</p>
      <Button
        type="button"
        className="h-11"
        onClick={() => {
          audio.current ??= new AudioContext();
          void audio.current.resume();
          setCount(0);
          setRunning((r) => !r);
        }}
      >
        {running ? "Stop the beat" : "Start the beat"}
      </Button>
      <p aria-hidden="true" className="text-2xl font-semibold tabular-nums">
        {running ? (count % 30) + 1 : "–"}
      </p>
    </section>
  );
}

export function Drills() {
  return (
    <div className="space-y-4">
      {TOPICS.map((topic) => (
        <details key={topic} className="rounded-xl border border-border p-3">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{topic} scenes</summary>
          <div className="space-y-3 pt-2">
            {SCENES.filter((s) => s.topic === topic).map((s, i) => (
              <SceneCard key={s.id} scene={s} index={i + 1} />
            ))}
          </div>
        </details>
      ))}
      <Beat />
    </div>
  );
}
