"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { completeStepAction, saveCheckAction, undoStepAction, type SkillResult } from "../actions";
import type { Ladder, LadderProgress, SkillStep, StepRecord } from "../types";

const box = "rounded-xl border border-border bg-card p-4";
const tick = "flex min-h-11 items-start gap-3 py-2 text-sm";

function useSave() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (action: () => Promise<SkillResult>, onOk?: () => void) =>
    start(async () => {
      setError(null);
      try {
        const result = await action();
        if (result.ok) onOk?.();
        else setError(result.error);
      } catch {
        setError("Could not save. Check your connection and try again.");
      }
    });
  return { pending, error, run };
}

export function LadderView({ ladder, progress, nextId, dueIds }: { ladder: Ladder; progress: LadderProgress; nextId: string | null; dueIds: string[] }) {
  const records = progress.steps;
  const done = ladder.steps.filter((step) => records[step.id]).length;

  return (
    <div className="space-y-4">
      {ladder.safety?.length ? (
        <section className="rounded-xl border border-destructive/40 p-4" aria-label="Safety">
          <h2 className="flex items-center gap-2 font-semibold"><ShieldAlert className="size-4" aria-hidden="true" /> Safety first</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {ladder.safety.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </section>
      ) : null}

      <p role="status" className="text-sm text-muted-foreground">{done} of {ladder.steps.length} steps done</p>
      <StartCheck key={String(progress.checked)} ladder={ladder} progress={progress} />

      <ol className="space-y-2">
        {ladder.steps.map((step, index) => (
          <li key={step.id}>
            <Step ladder={ladder} step={step} number={index + 1} record={records[step.id]} current={step.id === nextId} due={dueIds.includes(step.id)} />
          </li>
        ))}
      </ol>

      {ladder.tools?.length ? (
        <section className={box}>
          <h2 className="font-semibold">Practise in the app</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {ladder.tools.map((tool) => (
              <li key={tool.href}><Button asChild variant="outline" className="h-11"><Link href={tool.href}>{tool.title}</Link></Button></li>
            ))}
          </ul>
        </section>
      ) : null}

      {ladder.sources?.length ? (
        <details className="text-sm text-muted-foreground">
          <summary className="min-h-11 cursor-pointer py-2">Sources and limits</summary>
          <ul className="list-disc space-y-1 pl-5">
            {ladder.sources.map((source) => (
              <li key={source.title}>{source.href ? <a className="underline" href={source.href} target="_blank" rel="noreferrer">{source.title}</a> : source.title}</li>
            ))}
          </ul>
          <p className="mt-2">General information, not reviewed by a qualified professional for your situation.</p>
        </details>
      ) : null}
    </div>
  );
}

function StartCheck({ ladder, progress }: { ladder: Ladder; progress: LadderProgress }) {
  const [ticked, setTicked] = useState(() => ladder.steps.filter((step) => progress.steps[step.id]).map((step) => step.id));
  const [open, setOpen] = useState(!progress.checked);
  const { pending, error, run } = useSave();
  const askable = ladder.steps.filter((step) => !step.inPerson && progress.steps[step.id]?.how !== "real");

  return (
    <details className={box} open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="min-h-11 cursor-pointer py-2 font-semibold">{progress.checked ? "Redo the start check" : "Start check: what can you already do?"}</summary>
      <fieldset className="mt-1">
        <legend className="text-sm text-muted-foreground">Tick only what you could do today without help. Leave it empty if you are new.</legend>
        {askable.map((step) => (
          <label key={step.id} className={tick}>
            <input type="checkbox" className="mt-0.5 size-5 accent-primary" checked={ticked.includes(step.id)} onChange={(event) => setTicked((all) => (event.target.checked ? [...all, step.id] : all.filter((id) => id !== step.id)))} />
            <span>I can {step.canDo}</span>
          </label>
        ))}
      </fieldset>
      <Button className="mt-2 h-11" disabled={pending} onClick={() => run(() => saveCheckAction(ladder.id, ticked), () => setOpen(false))}>
        {pending ? "Saving…" : "Save my starting point"}
      </Button>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </details>
  );
}

function Step({ ladder, step, number, record, current, due }: { ladder: Ladder; step: SkillStep; number: number; record?: StepRecord; current: boolean; due: boolean }) {
  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const { pending, error, run } = useSave();
  const status = due ? "Refresh due" : record ? (record.how === "real" ? `Done ${record.day}` : "You said you can") : current ? "Next" : "";

  return (
    <details className={`${box} ${current ? "border-primary" : ""}`} open={current || undefined}>
      <summary className="flex min-h-11 cursor-pointer items-center gap-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border text-xs">
          {record ? <Check className="size-4 text-primary" aria-label="Done" /> : number}
        </span>
        <span className="min-w-0 flex-1 font-medium">{step.title}</span>
        <span className="shrink-0 text-xs text-muted-foreground">{status}</span>
      </summary>
      <div className="mt-3 space-y-3 text-sm">
        {step.why && <p className="text-muted-foreground">{step.why}</p>}
        <ul className="list-disc space-y-1 pl-5">{step.how.map((line) => <li key={line}>{line}</li>)}</ul>
        {step.stop && <p className="rounded-lg border border-destructive/40 p-3"><strong>Stop: </strong>{step.stop}</p>}
        <p><strong>Done when: </strong>{step.doneWhen}</p>
        {step.link && <Button asChild variant="outline" className="h-11"><Link href={step.link.href}>{step.link.title}</Link></Button>}
        {record?.note && <p className="text-muted-foreground">Your note: {record.note}</p>}
        <label className="block">
          <span className="text-muted-foreground">How did it go? (optional, private)</span>
          <Textarea className="mt-1" maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} />
        </label>
        {step.inPerson && (
          <label className={tick}>
            <input type="checkbox" className="mt-0.5 size-5 accent-primary" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
            <span>I did this in person with a qualified instructor.</span>
          </label>
        )}
        <div className="flex flex-wrap gap-2">
          <Button className="h-11" disabled={pending || (step.inPerson && !confirmed)} onClick={() => run(() => completeStepAction(ladder.id, step.id, note, confirmed), () => setNote(""))}>
            {pending ? "Saving…" : record?.how === "real" ? "I did it again" : "I did it for real"}
          </Button>
          {record && <Button variant="ghost" className="h-11" disabled={pending} onClick={() => run(() => undoStepAction(ladder.id, step.id))}>Undo</Button>}
        </div>
        {error && <p role="alert" className="text-destructive">{error}</p>}
      </div>
    </details>
  );
}
