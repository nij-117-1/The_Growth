"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the intercept is a worksheet with a letter box
// under every symbol, methods are one-tap chips, the next case starts from the result, and the record is a
// codebook of every code by level.
/** Case file: read the intercept, name the code, decode it, then debrief. */
import { useEffect, useRef, useState, useTransition } from "react";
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
import { Codebook } from "./Codebook";
import { Worksheet } from "./Worksheet";

/** What is kept in the browser, so a reload does not lose the case. */
interface Work {
  view: CaseView;
  kind: CodeKind | "";
  answer: string;
  reasoning: string;
  hints: string[];
  result: CheckResult | null;
  debrief: Debrief | null;
  /** Worksheet letters by symbol. Missing in cases saved before the worksheet. */
  filled?: Record<string, string>;
  /** Set when the counted check moved the person's level. */
  moved?: { to: Level; up: boolean };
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
const field = "h-11 rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring";
const sibling = "flex min-h-11 flex-col justify-center rounded-lg border bg-card px-3 py-1.5 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring";
/** A worked start, so the sheet can be tried before a case is opened. Never recorded. */
const EXAMPLE = "WKH GRRU LV RSHQ";

export function Codebreaker({ username, initial }: { username: string; initial: CodeProgress }) {
  const [stored, setStored] = useStoredText(`gym.codes.${username}`);
  const work = parse(stored);
  const [progress, setProgress] = useState(initial);
  const [level, setLevel] = useState<Level>(initial.level);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  /** Which "new case" button was pressed once over unfinished work. */
  const [confirm, setConfirm] = useState<boolean | null>(null);
  const [example, setExample] = useState<Record<string, string>>({ W: "T", K: "H", H: "E" });
  const resultRef = useRef<HTMLHeadingElement>(null);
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

  const result = work?.result ?? null;
  const closed = Boolean(result?.solution);
  /** An open case with something in it would be lost by opening another. */
  const unfinished = Boolean(work && !closed && (work.kind || work.answer || work.reasoning || work.hints.length || Object.values(work.filled ?? {}).some(Boolean)));

  const open = (useAi: boolean) => {
    if (unfinished && confirm !== useAi) return setConfirm(useAi);
    setConfirm(null);
    run(useAi ? "Writing your case…" : "Opening a case…", async () => {
      const made = await newCaseAction({ level, useAi });
      if (!made.ok) return setError(made.error);
      setStored(JSON.stringify({ view: made.data, kind: "", answer: "", reasoning: "", hints: [], result: null, debrief: null, filled: {} } satisfies Work));
    });
  };
  const check = (reveal: boolean) =>
    work &&
    run(reveal ? "Opening the solution…" : "Checking…", async () => {
      const done = await checkCaseAction({ token: work.view.token, kind: work.kind, answer: work.answer, hints: work.hints.length, reveal });
      if (!done.ok) return setError(done.error);
      setProgress(done.data.progress);
      // Follow a level change, so the next case matches it.
      if (done.data.counted && done.data.progress.level !== progress.level) setLevel(done.data.progress.level);
      const to = done.data.progress.level;
      const moved = done.data.counted && to !== progress.level ? { to, up: to > progress.level } : work.moved;
      update(work.view.token, { result: done.data, moved });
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

  // A new result is brought into view, so it is not missed below a long worksheet.
  const outcome = result ? `${result.solved}-${result.solution ? "open" : "closed"}` : "";
  const seen = useRef(outcome);
  useEffect(() => {
    if (outcome && outcome !== seen.current) resultRef.current?.scrollIntoView({ block: "nearest" });
    seen.current = outcome;
  }, [outcome]);

  const status = (
    <>
      {pending && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />{busy}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </>
  );

  const starter = (
    <section aria-labelledby="new-case" className={card}>
      <h2 id="new-case" className="font-semibold">{work ? "Another case" : "Open a case"}</h2>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid min-w-0 max-w-full gap-1 text-sm font-medium">
          Level
          <select value={level} onChange={(e) => setLevel(Number(e.target.value) as Level)} className={field}>
            {([1, 2, 3] as const).map((l) => (
              <option key={l} value={l}>{l}. {LEVELS[l].title}{l === progress.level ? " (your level)" : ""}</option>
            ))}
          </select>
        </label>
        <Button className="h-11" variant={work && !closed ? "outline" : "default"} disabled={pending} onClick={() => open(true)}>{confirm === true ? "Discard this case?" : "New AI case"}</Button>
        <Button variant="outline" className="h-11" disabled={pending} onClick={() => open(false)}>{confirm === false ? "Discard this case?" : "Ready-made case"}</Button>
      </div>
      {confirm !== null && <p role="alert" className="text-sm">Your work on the open case will be lost. Press again to replace it.</p>}
      <p className="text-xs text-muted-foreground">
        An AI case sends your AI model only the required message length and a random number. The app encrypts and marks every case itself.
      </p>
    </section>
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Codebreaker</h1>
          <p className="text-sm text-muted-foreground">Spot a concealed message, name the method and decode it.</p>
        </div>
        <nav aria-label="Related code practice" className="flex flex-wrap gap-2">
          <Link href="/think/codes/signals" className={sibling}><span className="font-medium">Signal Desk</span><span className="text-xs text-muted-foreground">Coded message or clean?</span></Link>
          <Link href="/think/codes/stego" className={sibling}><span className="font-medium">Steganography Lab</span><span className="text-xs text-muted-foreground">Hide and find messages</span></Link>
        </nav>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
          {!work ? (
            <>
              {starter}
              {status}
              <section className={card}>
                <h2 className="font-semibold">Try the worksheet</h2>
                <p className="font-mono">{EXAMPLE}</p>
                <p className="text-sm text-muted-foreground">Every letter is moved three places along, a Caesar shift. Three letters are filled in for you. Nothing here is recorded.</p>
                <Worksheet text={EXAMPLE} filled={example} onFill={setExample} />
              </section>
            </>
          ) : (
            <>
              <section className={card}>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Level {work.view.level} · {work.view.source === "ai" ? "AI-written scene" : "Ready-made scene"}
                </p>
                {work.view.notice && <p className="text-sm text-muted-foreground">{work.view.notice}</p>}
                <h2 className="font-semibold">{work.view.sender}</h2>
                <p className="text-sm">{work.view.scene}</p>
                <p className="whitespace-pre-wrap break-words rounded-lg border bg-muted p-3 font-mono text-lg">{work.view.ciphertext}</p>
                <Worksheet
                  key={work.view.token}
                  text={work.view.ciphertext}
                  filled={work.filled ?? {}}
                  onFill={(filled) => update(work.view.token, { filled })}
                  onUse={closed ? undefined : (answer) => update(work.view.token, { answer })}
                />
              </section>

              <form className={card} onSubmit={(e) => { e.preventDefault(); check(false); }}>
                <fieldset disabled={closed}>
                  <legend className="mb-1.5 text-sm font-medium">1. Which method is it?</legend>
                  <div className="flex flex-wrap gap-2">
                    {work.view.options.map((kind) => (
                      <label key={kind} className="flex min-h-11 cursor-pointer items-center rounded-full border border-input bg-background px-4 text-sm has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-disabled:cursor-default has-disabled:opacity-60 has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2">
                        <input type="radio" required name="method" value={kind} checked={work.kind === kind} onChange={() => update(work.view.token, { kind })} className="sr-only" />
                        {CODE_NAMES[kind]}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="grid gap-1 text-sm font-medium">
                  2. Decoded message
                  <input required disabled={closed} value={work.answer} maxLength={200} autoComplete="off" spellCheck={false} onChange={(e) => update(work.view.token, { answer: e.target.value })} className={`${field} font-mono`} />
                </label>
                <label className="grid gap-1 text-sm font-medium">
                  3. What gave it away? (optional)
                  <Textarea value={work.reasoning} maxLength={1000} onChange={(e) => update(work.view.token, { reasoning: e.target.value })} />
                </label>
                {work.hints.length > 0 && (
                  <ol aria-label="Hints" className="list-decimal space-y-1 rounded-lg bg-muted py-2 pl-8 pr-3 text-sm">{work.hints.map((text) => <li key={text}>{text}</li>)}</ol>
                )}
                {!closed && (
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" className="h-11 px-8" disabled={pending}>Check</Button>
                    <Button type="button" variant="outline" className="h-11" disabled={pending || work.hints.length >= MAX_HINTS} onClick={hint}>Hint ({MAX_HINTS - work.hints.length} left)</Button>
                    <Button type="button" variant="ghost" className="h-11" disabled={pending} onClick={() => check(true)}>Show solution</Button>
                  </div>
                )}
                {!closed && status}
                <p className="text-xs text-muted-foreground">Only your first check or solution request per case goes on your record.</p>
              </form>

              {result && (
                <section className={`${card} ${result.solved ? "border-primary" : ""}`}>
                  <h2 ref={resultRef} role="status" className="text-lg font-semibold">{result.solved ? "Decoded" : closed ? "Solution" : "Not yet decoded"}</h2>
                  {!(closed && !result.solved) && (
                    <p className="text-sm">Method: {result.identified ? "correct" : "not this one"}. Message: {result.solved ? "correct" : "not yet"}.</p>
                  )}
                  {!closed && <p className="text-sm text-muted-foreground">Change your answer and check again, or take a hint.</p>}
                  {work.moved && <p className="text-sm font-medium">{work.moved.up ? "You moved up to level" : "Your level is now"} {work.moved.to}: {LEVELS[work.moved.to].title}.</p>}
                  {result.solution && <ul className="space-y-1 text-sm">{result.solution.map((step) => <li key={step}>{step}</li>)}</ul>}
                  {closed && (
                    <Button className="h-11" disabled={pending} onClick={() => open(work.view.source === "ai")}>
                      Next {work.view.source === "ai" ? "AI" : "ready-made"} case
                    </Button>
                  )}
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
                    <div className="space-y-1 border-t pt-3">
                      <Button variant="outline" className="h-11" disabled={pending} onClick={debrief}>Get AI debrief</Button>
                      <p className="text-xs text-muted-foreground">Sends the case, your chosen method, answer and reasoning to your AI model.</p>
                    </div>
                  ))}
                  {closed && status}
                </section>
              )}
            </>
          )}
        </div>
        <div className="min-w-0 space-y-4">
          {work && <Bench key={work.view.token} text={work.view.ciphertext} />}
          {work && starter}
          <Codebook progress={progress} />
        </div>
      </div>
    </div>
  );
}
