"use client";

/** Breathe, sort worries into "I can act" and "let go", pick one. Nothing written here is saved. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { recordDrillAction } from "../actions/inner";
import { suggestsDanger } from "../lib/safety";
import { BackToFeel } from "./BackToFeel";
import { Chip } from "./Chip";
import { PracticeLine, SafetyNote } from "./SafetyNote";
import { TwoMinutes } from "./TwoMinutes";

type Worry = { id: number; text: string; act: boolean | null };

export function StressNow() {
  const [draft, setDraft] = useState("");
  const [worries, setWorries] = useState<Worry[]>([]);
  const [pick, setPick] = useState<number | null>(null);
  const actionable = worries.filter((worry) => worry.act);
  const chosen = actionable.find((worry) => worry.id === pick);

  const add = () => {
    if (!draft.trim()) return;
    setWorries((list) => [...list, { id: (list.at(-1)?.id ?? 0) + 1, text: draft.trim(), act: null }]);
    setDraft("");
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <BackToFeel />
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Stressed now</h1>
        <p className="text-sm text-muted-foreground">Breathe, sort, pick one thing. About 5 minutes. Nothing you type here is saved.</p>
      </header>
      <section className="rounded-xl border bg-card p-4"><TwoMinutes action="breathe" /></section>
      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-semibold">What is on your mind?</h2>
        <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); add(); }}>
          <Input aria-label="One worry" value={draft} maxLength={200} placeholder="e.g. The report is due Friday" onChange={(event) => setDraft(event.target.value)} className="h-11 text-base" />
          <Button type="submit" variant="outline" className="h-11" disabled={!draft.trim()}>Add</Button>
        </form>
        <ul className="space-y-3">
          {worries.map((worry) => (
            <li key={worry.id} className="space-y-2">
              <p className="break-words text-sm">{worry.text}</p>
              <div role="group" aria-label={`Sort: ${worry.text}`} className="flex flex-wrap gap-2">
                {[true, false].map((act) => (
                  <Chip key={String(act)} name={`sort-${worry.id}`} label={act ? "I can act" : "Let go for now"} checked={worry.act === act}
                    onChange={() => setWorries((list) => list.map((w) => (w.id === worry.id ? { ...w, act } : w)))} />
                ))}
              </div>
            </li>
          ))}
        </ul>
        {suggestsDanger(`${draft} ${worries.map((w) => w.text).join(" ")}`) && <SafetyNote />}
      </section>
      {actionable.length > 0 && (
        <section className="space-y-3 rounded-xl border bg-card p-4">
          <h2 className="font-semibold">Pick one. The rest can wait.</h2>
          <div className="flex flex-wrap gap-2">
            {actionable.map((worry) => (
              <Chip key={worry.id} name="pick" label={worry.text} checked={pick === worry.id}
                onChange={() => { setPick(worry.id); if (pick === null) void recordDrillAction("stress").catch(() => {}); }} />
            ))}
          </div>
          <p role="status" className="text-sm">{chosen ? `Now do the first small step of: ${chosen.text}. Ten minutes is enough to begin.` : ""}</p>
        </section>
      )}
      <PracticeLine>If stress stays too much to cope with, talk to a health or social service, or someone you trust.</PracticeLine>
    </div>
  );
}
