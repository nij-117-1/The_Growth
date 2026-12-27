"use client";
/** Signal Desk: judge each message as clean or coded, then review the whole set. */
import { useState, useTransition } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LEVELS, type Level } from "../lib/ciphers";
import { SET_SIZE, type SignalRecord } from "../lib/signals";
import { markSetAction, newSetAction, type SetResult, type SetView } from "../signal-actions";

const card = "space-y-3 rounded-xl border bg-card p-4";
const rate = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "none yet");

export function SignalDesk({ level: start, initial }: { level: Level; initial: SignalRecord }) {
  const [level, setLevel] = useState<Level>(start);
  const [set, setSet] = useState<SetView | null>(null);
  const [flags, setFlags] = useState<(boolean | null)[]>([]);
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<SetResult | null>(null);
  const [record, setRecord] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [pending, startTransition] = useTransition();

  const run = (label: string, task: () => Promise<void>) => {
    setError("");
    setBusy(label);
    startTransition(async () => {
      try {
        await task();
      } catch {
        setError("Something went wrong. Your choices are kept. Try again.");
      }
    });
  };

  const newSet = () =>
    run("Writing a new set…", async () => {
      const made = await newSetAction({ level });
      if (!made.ok) return setError(made.error);
      setSet(made.data);
      setFlags(Array(made.data.texts.length).fill(null));
      setIndex(0);
      setResult(null);
    });

  const judge = (flagged: boolean) => {
    const next = flags.map((value, i) => (i === index ? flagged : value));
    setFlags(next);
    const open = next.findIndex((value) => value === null);
    if (open >= 0) setIndex(open);
  };

  const mark = () =>
    set &&
    run("Marking the set…", async () => {
      const done = await markSetAction({ token: set.token, flagged: flags.map(Boolean) });
      if (!done.ok) return setError(done.error);
      setResult(done.data);
      setRecord(done.data.record);
    });

  const judged = flags.filter((value) => value !== null).length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Signal Desk</h1>
        <p className="text-sm text-muted-foreground">Some of these messages hide a code. Flag those and pass the rest. Odd-looking does not mean coded.</p>
        <Link href="/think/codes" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">Back to Codebreaker</Link>
      </header>

      <div className={`${card} flex flex-wrap items-end gap-3 space-y-0`}>
        <label className="grid gap-1 text-sm font-medium">
          Level
          <select value={level} onChange={(e) => setLevel(Number(e.target.value) as Level)} className="h-11 rounded-md border bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {([1, 2, 3] as const).map((l) => <option key={l} value={l}>{l}. {LEVELS[l].title}</option>)}
          </select>
        </label>
        <Button className="h-11" variant={set && !result ? "outline" : "default"} disabled={pending} onClick={newSet}>New set of {SET_SIZE}</Button>
        <p className="w-full text-xs text-muted-foreground">No AI is used on this page.</p>
      </div>

      {pending && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />{busy}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {!set && (
        <section className={card}>
          <p className="font-medium">Example</p>
          <p className="font-mono">Meeting moved to Thursday, same room.</p>
          <p className="text-sm text-muted-foreground">Clean: ordinary wording, nothing hidden. Mark it Clean.</p>
          <p className="font-mono">WKH GRRU LV RSHQ</p>
          <p className="text-sm text-muted-foreground">Coded: every letter moved three places along. Mark it Coded. Open a new set to start.</p>
        </section>
      )}

      {set && !result && (
        <div className="grid items-start gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <nav aria-label="Messages in this set" className="grid grid-cols-4 gap-2 lg:grid-cols-1">
            {set.texts.map((text, i) => (
              <Button key={text} variant={i === index ? "secondary" : "outline"} className="h-11 justify-between gap-1" aria-current={i === index} onClick={() => setIndex(i)}>
                <span>#{i + 1}</span>
                <span className="text-xs text-muted-foreground">{flags[i] === null ? "open" : flags[i] ? "coded" : "clean"}</span>
              </Button>
            ))}
          </nav>
          <section className={card}>
            <h2 className="font-semibold">Message {index + 1} of {set.texts.length}</h2>
            <p className="min-h-32 whitespace-pre-wrap break-words rounded-lg border bg-muted p-3 font-mono text-base">{set.texts[index]}</p>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <Button variant={flags[index] === false ? "default" : "outline"} aria-pressed={flags[index] === false} className="h-12 sm:w-40" onClick={() => judge(false)}>Clean</Button>
              <Button variant={flags[index] === true ? "default" : "outline"} aria-pressed={flags[index] === true} className="h-12 sm:w-40" onClick={() => judge(true)}>Coded</Button>
            </div>
            <div className="flex flex-wrap items-center gap-3 border-t pt-3">
              <Button className="h-11" disabled={pending || judged < set.texts.length} onClick={mark}>Mark the set</Button>
              <p role="status" className="text-sm text-muted-foreground">{judged} of {set.texts.length} judged</p>
            </div>
          </section>
        </div>
      )}

      {result && (
        <section className={card}>
          <h2 role="status" className="font-semibold">{result.score.hits + result.score.cleared} of {result.signals.length} judged correctly</h2>
          <p className="text-sm">Caught {result.score.hits}, missed {result.score.misses}, false alarms {result.score.falseAlarms}.</p>
          <ol className="space-y-2">
            {result.signals.map((signal, i) => {
              const right = signal.coded === flags[i];
              return (
                <li key={signal.text}>
                  <details open={!right} className="rounded-lg border px-3">
                    <summary className="cursor-pointer py-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      #{i + 1} was {signal.coded ? "coded" : "clean"}: you were {right ? "right" : "wrong"}
                    </summary>
                    <div className="space-y-2 pb-3 text-sm">
                      <p className="whitespace-pre-wrap break-words font-mono">{signal.text}</p>
                      <ul>{signal.why.map((line) => <li key={line}>{line}</li>)}</ul>
                    </div>
                  </details>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {record.done.length > 0 && (
        <section className={card}>
          <h2 className="font-semibold">Your record over {record.done.length === 200 ? "200 or more" : record.done.length} {record.done.length === 1 ? "set" : "sets"}</h2>
          <p className="text-sm">
            Coded messages caught: {rate(record.hits, record.hits + record.misses)}. Clean messages wrongly flagged: {rate(record.falseAlarms, record.falseAlarms + record.cleared)}.
          </p>
        </section>
      )}
      <p className="text-xs text-muted-foreground">This record is not tied to a skill. It is shared across all your skills, because the signal practice is general.</p>
    </div>
  );
}
