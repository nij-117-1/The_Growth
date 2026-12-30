"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: an analyst's desk, with a row of eight
// message slips (filled when flagged), a test bench beside the message, level cards instead of a select,
// 1 and 2 as keys while focus is on the desk, and a small bar chart of the latest sets.
/** Signal Desk: judge each message as clean or coded, then review the whole set. */
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useStoredText } from "../../components/useStoredText";
import { CODE_NAMES, LEVELS, type Level } from "../lib/ciphers";
import { SET_SIZE, SIGNAL_KINDS, type SignalRecord } from "../lib/signals";
import { markSetAction, newSetAction } from "../signal-actions";
import { SignalPlay, type Judging } from "./SignalPlay";
import { SignalRecordPanel } from "./SignalRecordPanel";
import { SignalReview, type Marked } from "./SignalReview";

/** The set in progress, kept in this browser so a reload or a detour does not lose the judgements. */
type Work = Judging & { token: string; level: Level };

function parseWork(stored: string): Work | null {
  try {
    const work = JSON.parse(stored) as Work;
    const ok = typeof work.token === "string" && work.texts.length === SET_SIZE && work.flags.length === SET_SIZE && work.texts[work.index] !== undefined;
    return ok && [1, 2, 3].includes(work.level) ? work : null;
  } catch {
    return null;
  }
}

export function SignalDesk({ username, level: start, initial }: { username: string; level: Level; initial: SignalRecord }) {
  const [level, setLevel] = useState<Level>(start);
  const [stored, setStored] = useStoredText(`gym.signals.${username}`);
  const [marked, setMarked] = useState<Marked | null>(null);
  const [record, setRecord] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [confirming, setConfirming] = useState<"new" | "level" | null>(null);
  const [pending, startTransition] = useTransition();
  const slip = useRef<HTMLParagraphElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);

  const work = parseWork(stored);
  const save = (next: Work) => setStored(JSON.stringify(next));
  const judged = work?.flags.filter((flag) => flag !== null).length ?? 0;

  // After a new set or a marking, take keyboard and screen reader users to what changed.
  useEffect(() => {
    if (!moveFocus.current) return;
    const target = marked ? heading.current : slip.current;
    if (!target) return;
    moveFocus.current = false;
    target.focus({ preventScroll: true });
    target.closest("[data-desk]")?.scrollIntoView({ block: "nearest" });
  });

  const run = (label: string, task: () => Promise<void>) => {
    setError("");
    setConfirming(null);
    setBusy(label);
    startTransition(async () => {
      try {
        await task();
      } catch {
        setError("Something went wrong. Your choices are kept. Try again.");
      }
    });
  };

  const newSet = (chosen: Level) =>
    run("Writing a new set…", async () => {
      const made = await newSetAction({ level: chosen });
      if (!made.ok) return setError(made.error);
      moveFocus.current = true;
      setLevel(chosen);
      setMarked(null);
      save({ token: made.data.token, texts: made.data.texts, flags: Array(made.data.texts.length).fill(null), index: 0, level: chosen });
    });

  const leave = () => {
    setConfirming(null);
    setError("");
    setStored("");
  };

  const judge = (flagged: boolean) => {
    if (!work || pending) return;
    const flags = work.flags.map((flag, i) => (i === work.index ? flagged : flag));
    // The next open slip after this one, wrapping round.
    const next = flags.map((_, step) => (work.index + 1 + step) % flags.length).find((i) => flags[i] === null);
    save({ ...work, flags, index: next ?? work.index });
  };

  const mark = () =>
    work &&
    run("Marking the set…", async () => {
      const flags = work.flags.map(Boolean);
      const done = await markSetAction({ token: work.token, flagged: flags });
      if (!done.ok) return setError(done.error);
      moveFocus.current = true;
      setMarked({ ...done.data, flags, level: work.level });
      setRecord(done.data.record);
      setStored("");
    });

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Signal Desk</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">Some of these messages hide a code. Flag those and pass the rest. Odd-looking does not mean coded.</p>
        </div>
        <Link href="/think/codes" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">Back to Codebreaker</Link>
      </header>

      {pending && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />{busy}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {work ? (
        <>
          <SignalPlay {...work} pending={pending} slipRef={slip} onOpen={(index) => save({ ...work, index })} onJudge={judge} onMark={mark} />
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Level {work.level}: {LEVELS[work.level].title}.</span>
            {confirming ? (
              <>
                <Button variant="destructive" className="h-11" disabled={pending} onClick={() => (confirming === "new" ? newSet(work.level) : leave())}>
                  Discard {judged} judged and {confirming === "new" ? "start a new set" : "choose a level"}
                </Button>
                <Button variant="ghost" className="h-11" onClick={() => setConfirming(null)}>Keep this set</Button>
              </>
            ) : (
              <>
                <Button variant="ghost" className="h-11" disabled={pending} onClick={() => (judged ? setConfirming("new") : newSet(work.level))}>New set</Button>
                <Button variant="ghost" className="h-11" disabled={pending} onClick={() => (judged ? setConfirming("level") : leave())}>Change level</Button>
              </>
            )}
          </div>
        </>
      ) : marked ? (
        <>
          <SignalReview marked={marked} headingRef={heading} pending={pending} onNext={newSet} />
          <Button variant="ghost" className="h-11" onClick={() => setMarked(null)}>Change level</Button>
          <SignalRecordPanel record={record} />
        </>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="space-y-4">
            <section className="space-y-3 rounded-xl border bg-card p-4">
              <fieldset className="space-y-2">
                <legend className="mb-2 font-semibold">Choose a level</legend>
                {([1, 2, 3] as const).map((l) => (
                  <label key={l} className={cn("flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 focus-within:ring-3 focus-within:ring-ring/60", level === l && "border-foreground bg-muted")}>
                    <input type="radio" name="signal-level" value={l} checked={level === l} onChange={() => setLevel(l)} className="size-4 accent-primary" />
                    <span>
                      <span className="block text-sm font-medium">{l}. {LEVELS[l].title}</span>
                      <span className="block text-xs text-muted-foreground">{SIGNAL_KINDS[l].map((kind) => CODE_NAMES[kind]).join(", ")}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <Button className="h-12 w-full text-base sm:w-auto sm:px-8" disabled={pending} onClick={() => newSet(level)}>New set of {SET_SIZE}</Button>
              <p className="text-xs text-muted-foreground">No AI is used on this page.</p>
            </section>
            <details className="rounded-xl border bg-card px-4" open={record.done.length === 0}>
              <summary className="min-h-11 cursor-pointer py-3 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/60">Example: clean or coded?</summary>
              <div className="space-y-2 pb-4 text-sm">
                <p className="font-mono text-base">Meeting moved to Thursday, same room.</p>
                <p className="text-muted-foreground">Clean: ordinary wording, nothing hidden.</p>
                <p className="font-mono text-base">WKH GRRU LV RSHQ</p>
                <p className="text-muted-foreground">Coded: every letter moved three places along. Shift back 3 reads THE DOOR IS OPEN.</p>
              </div>
            </details>
          </div>
          <SignalRecordPanel record={record} />
        </div>
      )}
    </div>
  );
}
