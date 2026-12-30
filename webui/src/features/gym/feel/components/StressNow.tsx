// Adopted design (design-lab, 2026-12-30). Differs on purpose: on desktop the breathing guide sits beside the worries (it stays in view while you sort); sorting is two large toggle buttons per worry instead of radio chips; a three-step progress line shows where you are; the empty state offers real examples to tap; picking a worry shows its first step with a way to choose again. Nothing typed is saved, as before.
"use client";

/** Breathe, sort worries into "I can act" and "let go", pick one. Nothing written here is saved. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { recordDrillAction } from "../actions/inner";
import { suggestsDanger } from "../lib/safety";
import { BackToFeel } from "./BackToFeel";
import { PracticeLine, SafetyNote } from "./SafetyNote";
import { StressBreath } from "./StressBreath";

type Worry = { id: number; text: string; act: boolean | null };

const EXAMPLES = ["The report is due Friday", "The neighbour's dog barks at night"];
const SORT_OPTIONS = [
  { act: true, label: "I can act" },
  { act: false, label: "Let go for now" },
] as const;
const TOGGLE = "min-h-11 rounded-lg border bg-card px-3 text-sm font-medium hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground";

export function StressNow() {
  const [draft, setDraft] = useState("");
  const [worries, setWorries] = useState<Worry[]>([]);
  const [pick, setPick] = useState<number | null>(null);
  const [breathed, setBreathed] = useState(false);
  const actionable = worries.filter((worry) => worry.act);
  const chosen = actionable.find((worry) => worry.id === pick);
  const unsorted = worries.filter((worry) => worry.act === null).length;
  const danger = suggestsDanger(`${draft} ${worries.map((worry) => worry.text).join(" ")}`);
  const steps = [
    { label: "Breathe", done: breathed },
    { label: "Sort", done: worries.length > 0 && unsorted === 0 },
    { label: "Pick one", done: chosen !== undefined },
  ];

  const add = (text = draft) => {
    if (!text.trim()) return;
    setWorries((list) => [...list, { id: (list.at(-1)?.id ?? 0) + 1, text: text.trim(), act: null }]);
    setDraft("");
  };

  const sort = (id: number, act: boolean) => {
    setWorries((list) => list.map((worry) => (worry.id === id ? { ...worry, act: worry.act === act ? null : act } : worry)));
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <BackToFeel />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Stressed now</h1>
        <p className="text-sm text-muted-foreground">Breathe, sort, pick one thing. About 5 minutes. Nothing you type here is saved.</p>
      </header>
      <ol aria-label="Progress" className="grid grid-cols-3 gap-2">
        {steps.map((step, index) => (
          <li key={step.label}
            className={`rounded-lg border px-2 py-2 text-center text-sm ${step.done ? "border-primary bg-primary/10 font-medium text-foreground" : "bg-card text-muted-foreground"}`}>
            <span className="sr-only">{step.done ? "Done: " : ""}</span>
            {index + 1}. {step.label}
          </li>
        ))}
      </ol>

      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-6 lg:space-y-0">
        <section aria-label="Slow breathing" className="rounded-xl border bg-card p-4 lg:sticky lg:top-4">
          <StressBreath onStart={() => setBreathed(true)} />
        </section>

        <div className="space-y-4">
          <section aria-labelledby="worries-heading" className="space-y-3 rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="worries-heading" className="font-semibold">What is on your mind?</h2>
              {worries.length > 0 && (
                <p className="text-xs text-muted-foreground">{unsorted > 0 ? `${unsorted} to sort` : "All sorted"}</p>
              )}
            </div>
            <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); add(); }}>
              <Input aria-label="One worry" value={draft} maxLength={200} placeholder="e.g. The report is due Friday" onChange={(event) => setDraft(event.target.value)} className="h-11 text-base" />
              <Button type="submit" variant="outline" className="h-11 px-4" disabled={!draft.trim()}>Add</Button>
            </form>

            {worries.length === 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Write one worry, then tap Add. Or try an example:</p>
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  {EXAMPLES.map((example) => (
                    <Button key={example} type="button" variant="outline" className="h-auto min-h-11 justify-start whitespace-normal text-left font-normal" onClick={() => setDraft(example)}>
                      {example}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <ul className="space-y-3">
              {worries.map((worry) => (
                <li key={worry.id} className="space-y-2 rounded-lg border p-3">
                  <p className="break-words text-sm font-medium">{worry.text}</p>
                  <div role="group" aria-label={`Sort: ${worry.text}`} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {SORT_OPTIONS.map((option) => (
                      <button key={option.label} type="button" aria-pressed={worry.act === option.act} className={TOGGLE} onClick={() => sort(worry.id, option.act)}>
                        {option.label}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            {worries.length > 0 && <p className="text-xs text-muted-foreground">Letting go is not giving up. You can change a choice by tapping it again.</p>}
            {danger && <SafetyNote />}
          </section>

          {actionable.length > 0 && (
            <section aria-labelledby="pick-heading" className="space-y-3 rounded-xl border bg-card p-4">
              <h2 id="pick-heading" className="font-semibold">Pick one. The rest can wait.</h2>
              <div role="group" aria-label="Pick one worry to act on" className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {actionable.map((worry) => (
                  <button key={worry.id} type="button" aria-pressed={pick === worry.id} className={`${TOGGLE} py-2 text-left whitespace-normal break-words`}
                    onClick={() => {
                      setPick(worry.id);
                      if (pick === null) void recordDrillAction("stress").catch(() => {});
                    }}>
                    {worry.text}
                  </button>
                ))}
              </div>
              <p role="status" className="text-sm font-medium">
                {chosen ? `Now do the first small step of: ${chosen.text.replace(/[.!?]+$/, "")}. Ten minutes is enough to begin.` : ""}
              </p>
              {chosen && (
                <Button type="button" variant="ghost" onClick={() => setPick(null)}>Choose a different one</Button>
              )}
            </section>
          )}
        </div>
      </div>

      <PracticeLine>If stress stays too much to cope with, talk to a health or social service, or someone you trust.</PracticeLine>
    </div>
  );
}
