"use client";
/** Case file: read the intercept, name the code, decode it, then debrief. */
import { useState, useTransition } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useStoredText } from "@/features/gym/components/useStoredText";
import {
  checkCaseAction, debriefAction, hintAction, newCaseAction, type CaseView, type CheckResult, type Debrief,
} from "../actions";
import { CODE_NAMES, LEVELS, MAX_HINTS, type CodeKind, type Level } from "../lib/ciphers";
import type { CodeProgress } from "../lib/progress";
import { Bench } from "./Bench";

/** What is kept in the browser, so a reload does not lose the case. */
interface Work {
  view: CaseView;
  kind: CodeKind | "";
  answer: string;
  reasoning: string;
  hints: string[];
  result: CheckResult | null;
  debrief: Debrief | null;
}

const parse = (raw: string): Work | null => {
  try {
    const value = JSON.parse(raw) as Work;
    return value?.view?.token ? value : null;
  } catch {
    return null;
  }
};

const card = "space-y-3 rounded-xl border bg-card p-4";
const percent = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`;

export function Codebreaker({ username, initial }: { username: string; initial: CodeProgress }) {
  const [stored, setStored] = useStoredText(`gym.codes.${username}`);
  const work = parse(stored);
  const [progress, setProgress] = useState(initial);
  const [level, setLevel] = useState<Level>(initial.level);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [pending, startTransition] = useTransition();

  /** Applies a change to the case that is current now, not the one shown when the request began. */
  const update = (token: string, change: Partial<Work>) => {
    const latest = parse(window.localStorage.getItem(`gym.codes.${username}`) ?? "") ?? work;
    if (latest?.view.token === token) setStored(JSON.stringify({ ...latest, ...change }));
  };

  const run = (label: string, task: () => Promise<void>) => {
    setError("");
    setBusy(label);
    startTransition(async () => {
      try {
        await task();
      } catch {
        setError("Something went wrong. Your work is kept. Try again.");
      }
    });
  };

  const open = (useAi: boolean) =>
    run(useAi ? "Writing your case…" : "Opening a case…", async () => {
      const made = await newCaseAction({ level, useAi });
      if (!made.ok) return setError(made.error);
      setStored(JSON.stringify({ view: made.data, kind: "", answer: "", reasoning: "", hints: [], result: null, debrief: null } satisfies Work));
    });

  const check = (reveal: boolean) =>
    work &&
    run(reveal ? "Opening the solution…" : "Checking…", async () => {
      const done = await checkCaseAction({ token: work.view.token, kind: work.kind, answer: work.answer, hints: work.hints.length, reveal });
      if (!done.ok) return setError(done.error);
      setProgress(done.data.progress);
      // Follow a level change, so the next case matches it.
      if (done.data.counted && done.data.progress.level !== progress.level) setLevel(done.data.progress.level);
      update(work.view.token, { result: done.data });
    });

  const hint = () =>
    work &&
    run("Getting a hint…", async () => {
      const next = await hintAction({ token: work.view.token, index: work.hints.length });
      if (!next.ok) return setError(next.error);
      update(work.view.token, { hints: [...work.hints, next.data] });
    });

  const debrief = () =>
    work &&
    run("Preparing the debrief…", async () => {
      const got = await debriefAction({ token: work.view.token, kind: work.kind, answer: work.answer, reasoning: work.reasoning });
      if (!got.ok) return setError(got.error);
      update(work.view.token, { debrief: got.data });
    });

  const result = work?.result ?? null;
  const closed = Boolean(result?.solution);
  const record = Object.entries(progress.kinds) as [CodeKind, NonNullable<CodeProgress["kinds"][CodeKind]>][];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Codebreaker</h1>
        <p className="text-sm text-muted-foreground">Spot a concealed message, name the method, decode it and explain how you knew.</p>
        <Link href="/think/codes/signals" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">Signal Desk: practise telling coded messages from clean ones</Link>
        <Link href="/think/codes/stego" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">Steganography Lab: hide and find messages inside text and pictures</Link>
      </header>

      <div className={`${card} flex flex-wrap items-end gap-3 space-y-0`}>
        <label className="grid gap-1 text-sm font-medium">
          Level
          <select value={level} onChange={(e) => setLevel(Number(e.target.value) as Level)} className="h-11 rounded-md border bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {([1, 2, 3] as const).map((l) => (
              <option key={l} value={l}>{l}. {LEVELS[l].title}{l === progress.level ? " (your level)" : ""}</option>
            ))}
          </select>
        </label>
        <Button className="h-11" disabled={pending} onClick={() => open(true)}>New AI case</Button>
        <Button variant="outline" className="h-11" disabled={pending} onClick={() => open(false)}>Ready-made case</Button>
        <p className="w-full text-xs text-muted-foreground">
          An AI case sends only the required message length to your AI model. The app encrypts and marks every case itself.
        </p>
      </div>

      {pending && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />{busy}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {!work ? (
        <div className={card}>
          <p className="font-medium">Example</p>
          <p className="font-mono">WKH GRRU LV RSHQ</p>
          <p className="text-sm text-muted-foreground">Every letter is moved three places along, a Caesar shift. It reads “THE DOOR IS OPEN”. Open a case to try one.</p>
        </div>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 space-y-4">
            <section className={card}>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                Level {work.view.level} · {work.view.source === "ai" ? "AI-written scene" : "Ready-made scene"}
              </p>
              {work.view.notice && <p className="text-sm text-muted-foreground">{work.view.notice}</p>}
              <h2 className="font-semibold">{work.view.sender}</h2>
              <p className="text-sm">{work.view.scene}</p>
              <p className="whitespace-pre-wrap break-words rounded-lg border bg-muted p-3 font-mono text-base">{work.view.ciphertext}</p>
            </section>

            <form className={card} onSubmit={(e) => { e.preventDefault(); check(false); }}>
              <label className="grid gap-1 text-sm font-medium">
                1. Which method is it?
                <select required disabled={closed} value={work.kind} onChange={(e) => update(work.view.token, { kind: e.target.value as CodeKind })} className="h-11 rounded-md border bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <option value="">Choose a method</option>
                  {work.view.options.map((kind) => <option key={kind} value={kind}>{CODE_NAMES[kind]}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium">
                2. Decoded message
                <input required disabled={closed} value={work.answer} maxLength={200} autoComplete="off" spellCheck={false} onChange={(e) => update(work.view.token, { answer: e.target.value })} className="h-11 rounded-md border bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring" />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                3. What gave it away? (optional)
                <Textarea value={work.reasoning} maxLength={1000} onChange={(e) => update(work.view.token, { reasoning: e.target.value })} />
              </label>
              {work.hints.length > 0 && (
                <ol className="list-decimal space-y-1 pl-5 text-sm">{work.hints.map((text) => <li key={text}>{text}</li>)}</ol>
              )}
              {!closed && (
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" className="h-11" disabled={pending}>Check</Button>
                  <Button type="button" variant="outline" className="h-11" disabled={pending || work.hints.length >= MAX_HINTS} onClick={hint}>Hint ({MAX_HINTS - work.hints.length} left)</Button>
                  <Button type="button" variant="ghost" className="h-11" disabled={pending} onClick={() => check(true)}>Show solution</Button>
                </div>
              )}
              <p className="text-xs text-muted-foreground">Only your first check or solution request per case goes on your record.</p>
            </form>

            {result && (
              <section className={card}>
                <h2 role="status" className="font-semibold">{result.solved ? "Decoded" : closed ? "Solution" : "Not yet decoded"}</h2>
                {!(closed && !result.solved) && (
                  <p className="text-sm">Method: {result.identified ? "correct" : "not this one"}. Message: {result.solved ? "correct" : "not yet"}.</p>
                )}
                {result.solution && <ul className="space-y-1 text-sm">{result.solution.map((step) => <li key={step}>{step}</li>)}</ul>}
                {closed && (work.debrief ? (
                  <div className="space-y-2 border-t pt-3 text-sm">
                    <p className="text-xs text-muted-foreground">AI-generated debrief. Check it against the solution.</p>
                    <dl className="space-y-2">
                      <div><dt className="font-medium">Went well</dt><dd>{work.debrief.wentWell}</dd></div>
                      <div><dt className="font-medium">Try next</dt><dd>{work.debrief.tryNext}</dd></div>
                      <div><dt className="font-medium">Habit to practise</dt><dd>{work.debrief.habit}</dd></div>
                    </dl>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <Button variant="outline" className="h-11" disabled={pending} onClick={debrief}>Get AI debrief</Button>
                    <p className="text-xs text-muted-foreground">Sends the case, your answer and your reasoning to your AI model.</p>
                  </div>
                ))}
              </section>
            )}
          </div>
          <Bench key={work.view.token} text={work.view.ciphertext} />
        </div>
      )}

      {record.length > 0 && (
        <section className={card}>
          <h2 className="font-semibold">Your record (first checks)</h2>
          <ul className="space-y-1 text-sm">
            {record.map(([kind, s]) => (
              <li key={kind}>{CODE_NAMES[kind]}: method named {percent(s.identified, s.tried)}, decoded {percent(s.solved, s.tried)} of {s.tried}</li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-xs text-muted-foreground">This record is not tied to a skill. It is shared across all your skills, because codebreaking is general practice.</p>
    </div>
  );
}
