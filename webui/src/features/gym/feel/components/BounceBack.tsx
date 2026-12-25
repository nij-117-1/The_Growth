"use client";

/** It went wrong: what happened, what was mine, what was not, one retry. Then a list of what you came back from. */
import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { deleteInnerAction, saveBounceAction, tryBounceAction } from "../actions/inner";
import type { Inner } from "../lib/calm";
import { suggestsDanger } from "../lib/safety";
import { BackToFeel } from "./BackToFeel";
import { Remove } from "./Remove";
import { PracticeLine, SafetyNote } from "./SafetyNote";

type Bounce = Inner["bounces"][number];
const EMPTY = { happened: "", mine: "", notMine: "", next: "" };
const QUESTIONS = [
  { key: "happened", label: "What happened?", hint: "Just the facts, as a camera would see them." },
  { key: "mine", label: "What was mine?", hint: "Something I did or could do differently. Optional." },
  { key: "notMine", label: "What was not mine?", hint: "Luck, timing, other people. Optional." },
  { key: "next", label: "One small thing to try next", hint: "Small enough to do this week." },
] as const;

export function BounceBack({ initial }: { initial: Bounce[] }) {
  const [list, setList] = useState(initial);
  const [form, setForm] = useState(EMPTY);
  const [outcomes, setOutcomes] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const run = (work: () => Promise<void>) => {
    setError("");
    setStatus("");
    startTransition(async () => {
      try {
        await work();
      } catch {
        setError("Something went wrong. Your words are kept. Try again.");
      }
    });
  };

  const open = list.filter((item) => !item.triedAt);
  const done = list.filter((item) => item.triedAt);
  const card = (item: Bounce) => (
    <details key={item.id} className="rounded-lg border bg-card p-3" open={!item.triedAt}>
      <summary className="min-h-6 cursor-pointer break-words text-sm font-medium">{item.happened.slice(0, 80)}</summary>
      <div className="mt-2 space-y-2 break-words text-sm">
        {QUESTIONS.slice(1).map(({ key, label }) => item[key] && <p key={key}><span className="font-medium">{label}</span> {item[key]}</p>)}
        {item.triedAt ? (
          item.result && <p><span className="font-medium">How it went:</span> {item.result}</p>
        ) : (
          <form className="space-y-2" onSubmit={(event) => {
            event.preventDefault();
            run(async () => {
              const result = await tryBounceAction(item.id, outcomes[item.id] ?? "");
              if (!result.ok) return setError(result.error);
              setList((all) => all.map((b) => (b.id === item.id ? { ...b, ...result.data } : b)));
              setStatus("You tried. That counts, however it went.");
            });
          }}>
            <label className="block space-y-1 font-medium">
              How did it go? <span className="font-normal text-muted-foreground">(optional)</span>
              <Textarea value={outcomes[item.id] ?? ""} maxLength={1000} onChange={(e) => setOutcomes((all) => ({ ...all, [item.id]: e.target.value }))} className="text-base" />
            </label>
            <Button type="submit" variant="outline" className="h-11" disabled={pending}>I tried it</Button>
          </form>
        )}
        <Remove what="this entry" disabled={pending} onConfirm={() => run(async () => {
          const result = await deleteInnerAction("bounces", item.id);
          if (!result.ok) return setError(result.error);
          setList((all) => all.filter((b) => b.id !== item.id));
          setStatus("Deleted.");
        })} />
      </div>
    </details>
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <BackToFeel />
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Bounce back</h1>
        <p className="text-sm text-muted-foreground">When something went wrong. Four questions, about 5 minutes.</p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <form className="min-w-0 space-y-4" onSubmit={(event) => {
          event.preventDefault();
          run(async () => {
            const result = await saveBounceAction(form);
            if (!result.ok) return setError(result.error);
            setList((all) => [result.data, ...all]);
            setForm(EMPTY);
            setStatus("Saved. Come back when you have tried your small step.");
          });
        }}>
          {QUESTIONS.map(({ key, label, hint }) => (
            <label key={key} className="block space-y-1 font-medium">
              {label}
              <span className="block text-sm font-normal text-muted-foreground">{hint}</span>
              <Textarea value={form[key]} maxLength={1000} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} className="text-base" />
            </label>
          ))}
          {suggestsDanger([...Object.values(form), ...Object.values(outcomes)].join("\n")) && <SafetyNote />}
          <Button type="submit" className="h-11 w-full sm:w-auto" disabled={!form.happened.trim() || !form.next.trim() || pending}>
            {pending ? "Please wait…" : "Save and try it"}
          </Button>
          <p role="status" className="text-sm">{status}</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <PracticeLine>Saved to your account and not sent to any AI. For a bigger life change, see <Link href="/skills/something-changed" className="underline">Something changed</Link>.</PracticeLine>
        </form>
        <aside aria-label="Your entries" className="min-w-0 space-y-2">
          <h2 className="font-semibold">To try</h2>
          {open.length === 0 && <p className="text-sm text-muted-foreground">Nothing waiting. For example: “Failed the driving test. Next: book one lesson on roundabouts.”</p>}
          {open.map(card)}
          <h2 className="pt-2 font-semibold">What I came back from</h2>
          {done.length === 0 && <p className="text-sm text-muted-foreground">Entries you have tried move here, to read on a bad day.</p>}
          {done.map(card)}
        </aside>
      </div>
    </div>
  );
}
