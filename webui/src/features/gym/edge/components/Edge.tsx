"use client";
// src/features/gym/edge/components/Edge.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the lines sit in a side column beside the current bar on desktop, and on phones a compact switcher sits above the bar, so the bar is the first thing read; the empty state explains the three steps and offers three starter skills that add with one tap; the ten levels are one tap away instead of hidden; the task is labelled as AI-written and the send button says what is shared with the model; the calls summary is in plain sentences. Time, word, judging and one-primary-action rules are kept.
/** The Edge: one line per skill, one bar just above it. Call your shot, then clear it or see what broke. */
import { useEffect, useState, useTransition } from "react";
import { Check as CheckIcon, Mountain, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState, ErrorState, LoadingState } from "@/features/common/components/states";
import { PageHeader } from "@/features/common/components/page-header";
import { FeaturePage } from "@/features/common/components/feature-page";
import { addLineAction, drillAction, giveUpAction, listLinesAction, removeLineAction, startBarAction, submitBarAction, type LineView } from "../actions";
import { barFor, calls, countWords, LEVEL_CHANGES, LIMITS, nextLevel, times, TOP_LEVEL, type Bar, type Result } from "../lib/ladder";

type Run = (label: string, work: () => Promise<string | void>) => void;

const STARTERS = ["Saying no politely", "Explaining a technical idea simply", "Apologising without excuses"];

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function Edge() {
  const [lines, setLines] = useState<LineView[] | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selected, setSelected] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [confirmId, setConfirmId] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let live = true;
    void listLinesAction().then((result) => {
      if (!live) return;
      if (result.ok) setLines(result.data);
      else setError(result.error);
    });
    return () => {
      live = false;
    };
  }, [reloadKey]);

  const run: Run = (label, work) => {
    setError("");
    setBusy(label);
    startTransition(async () => {
      try {
        setError((await work()) || "");
      } catch {
        setError("Something went wrong. Your text is kept. Try again.");
      }
    });
  };

  const put = (line: LineView) => {
    setLines((list) => (list?.some((item) => item.id === line.id) ? list.map((item) => (item.id === line.id ? line : item)) : [line, ...(list ?? [])]));
    setSelected(line.id);
  };

  const line = lines?.find((item) => item.id === selected) ?? lines?.[0];

  const addNamed = (skill: string) =>
    run("Adding…", async () => {
      const result = await addLineAction(skill);
      if (!result.ok) return result.error;
      put(result.data);
      setName("");
    });

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    addNamed(name);
  };

  const retry = () => {
    setError("");
    setLines(null);
    setReloadKey((key) => key + 1);
  };

  const remove = (id: string) => {
    if (confirmId !== id) return setConfirmId(id);
    run("Removing…", async () => {
      const result = await removeLineAction(id);
      if (!result.ok) return result.error;
      setLines((list) => list?.filter((item) => item.id !== id) ?? null);
      setConfirmId("");
    });
  };

  const header = (
    <PageHeader
      icon={Mountain}
      title="The Edge"
      description="Pick a skill, call your shot, then type your answer against the clock. The judge checks each rule and you drill only the one that broke. Tasks and answers go to your AI model."
    />
  );

  const pick = (id: string) => {
    setSelected(id);
    setConfirmId("");
  };

  /** Phones: a compact switcher above the bar. Desktop: the full list in the side column. */
  const lineButtons = (compact: boolean) =>
    (lines ?? []).map((item) => (
      <li key={item.id}>
        <button
          type="button"
          aria-pressed={item.id === line?.id}
          onClick={() => pick(item.id)}
          className={
            compact
              ? "min-h-11 rounded-full border border-border bg-card px-4 text-sm focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:bg-primary/10"
              : "w-full rounded-lg border border-border bg-card p-3 text-left focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-primary"
          }
        >
          {compact ? (
            <span className="max-w-[16rem] truncate">{item.name}</span>
          ) : (
            <>
              <span className="block truncate font-medium">{item.name}</span>
              <span className="text-xs text-muted-foreground">
                Proven: level {item.proven} of {TOP_LEVEL}
                {item.open ? " · a bar is open" : ""}
              </span>
              <span className="mt-2 flex gap-1" aria-hidden>
                {Array.from({ length: TOP_LEVEL }, (_, index) => (
                  <span key={index} className={`h-2 flex-1 rounded-full ${index < item.proven ? "bg-primary" : "bg-muted"}`} />
                ))}
              </span>
            </>
          )}
        </button>
      </li>
    ));

  const linesPanel = (
    <section aria-labelledby="edge-lines" className="space-y-3">
      <h2 id="edge-lines" className="font-semibold">
        Your lines
      </h2>
      <form onSubmit={add} className="flex flex-col gap-2">
        <Input
          aria-label="Skill to push"
          placeholder="Name a skill, e.g. saying no"
          value={name}
          maxLength={LIMITS.name}
          onChange={(event) => setName(event.target.value)}
          className="h-11 md:h-9"
        />
        <Button type="submit" variant="outline" disabled={pending || !name.trim()}>
          Add line
        </Button>
      </form>
      {lines && lines.length > 0 && <ul className="hidden space-y-2 @4xl:block">{lineButtons(false)}</ul>}
    </section>
  );

  return (
    <FeaturePage header={header} aside={linesPanel} asideLabel="Your lines">
      {lines && lines.length > 1 && (
        <nav aria-label="Switch line" className="@4xl:hidden">
          <ul className="flex flex-wrap gap-2">{lineButtons(true)}</ul>
        </nav>
      )}
      {error && <ErrorState message={error} onRetry={lines === null ? retry : undefined} />}
      {pending && <LoadingState label={busy} />}
      {lines === null && !error && <LoadingState label="Loading your lines…" />}

      {lines?.length === 0 && (
        <EmptyState
          icon={Mountain}
          title="No lines yet."
          action={
            <>
              <p className="w-full text-sm text-muted-foreground">Start with one of these, or name your own skill above.</p>
              {STARTERS.map((skill) => (
                <Button key={skill} type="button" variant="outline" disabled={pending} onClick={() => addNamed(skill)}>
                  {skill}
                </Button>
              ))}
            </>
          }
        >
          <div className="space-y-3 text-left">
            <p>A line is one skill you can show by typing. You start at level 1 and move up one bar at a time.</p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>Make your call: will you clear the next bar?</li>
              <li>Type your answer before the clock runs out.</li>
              <li>The judge checks each rule. You drill only the rule that broke.</li>
            </ol>
          </div>
        </EmptyState>
      )}

      {line && (
        <>
          {line.open ? (
            <Attempt key={`${line.id}-${line.open.startedAt}`} line={line} pending={pending} run={run} put={put} />
          ) : (
            <Between key={`${line.id}-${line.history.length}`} line={line} pending={pending} run={run} put={put} />
          )}
          <div>
            <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" disabled={pending} onClick={() => remove(line.id)}>
              <Trash2 className="size-4" aria-hidden />
              {confirmId === line.id ? `Tap again to remove “${line.name}” and its history` : "Remove this line"}
            </Button>
          </div>
        </>
      )}
    </FeaturePage>
  );
}

interface PanelProps {
  line: LineView;
  pending: boolean;
  run: Run;
  put: (line: LineView) => void;
}

function Rules({ bar }: { bar: Bar }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm">
      <li>Send within {clock(bar.seconds)}.</li>
      {bar.maxWords && <li>At most {bar.maxWords} words.</li>}
      {bar.rules.map((rule) => (
        <li key={rule.id}>{rule.label}</li>
      ))}
    </ul>
  );
}

/** No bar open: what happened last, then the next bar and your call. */
function Between({ line, pending, run, put }: PanelProps) {
  const last: Result | undefined = line.history[0];
  const bar = barFor(nextLevel(line));
  const score = calls(line.history);
  const atTop = line.proven >= TOP_LEVEL;

  const start = (call: boolean) =>
    run("Setting your bar…", async () => {
      const result = await startBarAction(line.id, call);
      if (!result.ok) return result.error;
      put(result.data);
    });

  return (
    <div className="space-y-4">
      {last && <LastResult line={line} last={last} pending={pending} run={run} />}

      <section aria-labelledby="edge-next" className="space-y-3 rounded-lg border border-border bg-card p-4">
        <h2 id="edge-next" className="font-semibold">
          {atTop ? `Top of the ladder: level ${TOP_LEVEL} again` : last?.cleared ? `One more, harder: level ${bar.level}` : `Your bar: level ${bar.level}`}
        </h2>
        {!atTop && <p className="text-sm font-medium">What changes: {bar.change}</p>}
        <Rules bar={bar} />
        <p className="text-sm">Make your call first. The task appears after it, and the clock starts then.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={pending} onClick={() => start(true)}>
            Yes, I will
          </Button>
          <Button type="button" variant="outline" disabled={pending} onClick={() => start(false)}>
            Probably not
          </Button>
        </div>
        <details className="text-sm">
          <summary className="min-h-11 cursor-pointer content-center">All {TOP_LEVEL} levels</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            {LEVEL_CHANGES.map((change, index) => {
              const level = index + 1;
              const status = level <= line.proven ? " · cleared" : level === bar.level ? " · next" : "";
              return (
                <li key={change} className={level === bar.level ? "font-semibold" : level <= line.proven ? "text-muted-foreground" : undefined}>
                  {change}
                  <span className="text-muted-foreground">{status}</span>
                </li>
              );
            })}
          </ol>
        </details>
      </section>

      {line.history.length > 0 && (
        <section aria-label="Your calls" className="space-y-1 rounded-lg border border-border p-3 text-sm">
          <p className="font-medium">Your calls on this line</p>
          <p className="text-muted-foreground">
            {score.saidNo > 0
              ? `You said “probably not” ${times(score.saidNo)} and cleared ${score.clearedAnyway} of those.`
              : "You have not said “probably not” yet."}{" "}
            {score.saidYes > 0
              ? `You said “yes, I will” ${times(score.saidYes)} and missed ${score.missedAnyway}.`
              : "You have not said “yes, I will” yet."}
          </p>
        </section>
      )}
    </div>
  );
}

function LastResult({ line, last, pending, run }: { line: LineView; last: Result; pending: boolean; run: Run }) {
  const broken = last.checks.find((check) => !check.met && check.id !== "time" && check.id !== "words" && check.id !== "gave-up");
  const [draft, setDraft] = useState("");
  const [drill, setDrill] = useState<{ met: boolean; note: string } | null>(null);

  const check = () =>
    run("Checking that one part…", async () => {
      const result = await drillAction(line.id, broken!.id, draft);
      if (!result.ok) return result.error;
      setDrill(result.data);
    });

  return (
    <section aria-labelledby="edge-last" className="space-y-3 rounded-lg border border-border bg-card p-4">
      <h2 id="edge-last" className="font-semibold">
        {last.cleared ? `Cleared level ${last.level}` : `Level ${last.level} not cleared yet`}
        {last.cleared && !last.call && ". You said you probably would not."}
      </h2>
      <ul className="space-y-2 text-sm">
        {last.checks.map((item) => (
          <li key={item.id} className="flex gap-2">
            {item.met ? <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-label="Met" /> : <X className="mt-0.5 size-4 shrink-0 text-destructive" aria-label="Not met" />}
            <span>
              {item.label} <span className="text-muted-foreground">{item.note}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">Time and word count are measured. The other checks are judged by AI and can be wrong.</p>
      <details className="text-sm">
        <summary className="min-h-11 cursor-pointer content-center">Task and your answer</summary>
        <p className="whitespace-pre-wrap text-muted-foreground">{last.task}</p>
        <p className="mt-2 whitespace-pre-wrap">{last.response || "(nothing sent)"}</p>
      </details>
      {broken && (
        <div className="space-y-2 border-t border-border pt-3">
          <p className="text-sm font-medium">Drill only what broke: {broken.label}</p>
          <Textarea aria-label="New version for the drill" rows={4} value={draft} maxLength={LIMITS.response} onChange={(event) => setDraft(event.target.value)} />
          <p className="text-xs text-muted-foreground">Sends this one rule and your new version to your AI model. Nothing is saved.</p>
          <Button type="button" variant="outline" disabled={pending || !draft.trim()} onClick={check}>
            Check this part
          </Button>
          {drill && (
            <p role="status" className="text-sm">
              {drill.met ? "That part holds now. " : "Not yet. "}
              {drill.note}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

/** A bar is open: the task, the clock and your answer. */
function Attempt({ line, pending, run, put }: PanelProps) {
  const open = line.open!;
  const bar = barFor(open.level);
  const storageKey = `gym.edge.draft.${line.id}.${open.startedAt}`;
  const [response, setResponse] = useState(() => open.response || (typeof window === "undefined" ? "" : (localStorage.getItem(storageKey) ?? "")));
  const [left, setLeft] = useState(line.secondsLeft);
  const [confirmStop, setConfirmStop] = useState(false);
  const sent = Boolean(open.submittedAt);

  useEffect(() => {
    if (sent) return;
    const end = Date.now() + line.secondsLeft * 1000;
    const timer = setInterval(() => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000))), 500);
    return () => clearInterval(timer);
  }, [line.secondsLeft, sent]);

  const type = (value: string) => {
    setResponse(value);
    localStorage.setItem(storageKey, value);
  };

  const finish = (work: typeof submitBarAction | typeof giveUpAction, label: string) =>
    run(label, async () => {
      const result = await work(line.id, response);
      if (result.ok) {
        localStorage.removeItem(storageKey);
        put(result.data);
        return;
      }
      // The answer may already be locked on the server even though judging failed.
      const fresh = await listLinesAction();
      const current = fresh.ok ? fresh.data.find((item) => item.id === line.id) : undefined;
      if (current) put(current);
      return result.error;
    });

  return (
    <section aria-labelledby="edge-open" className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="edge-open" className="font-semibold">
          Level {open.level}
        </h2>
        <p role="timer" className={`text-2xl font-semibold tabular-nums ${left === 0 && !sent ? "text-destructive" : ""}`}>
          {sent ? "Sent" : clock(left)}
        </p>
      </div>
      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">Task, written by AI</p>
        <p className="whitespace-pre-wrap">{open.task}</p>
      </div>
      <Rules bar={bar} />
      {left === 0 && !sent && <p className="text-sm">Time is up. You can still send it for feedback, but it will not clear the bar.</p>}
      <Textarea aria-label="Your answer" rows={8} autoFocus value={response} readOnly={sent} maxLength={LIMITS.response} onChange={(event) => type(event.target.value)} />
      <p className="text-xs text-muted-foreground">
        {countWords(response)}
        {bar.maxWords ? ` of ${bar.maxWords}` : ""} words
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" disabled={pending || !response.trim()} onClick={() => finish(submitBarAction, "Judging your answer…")}>
          {sent ? "Judge it again" : "Send it"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="text-muted-foreground"
          disabled={pending}
          onClick={() => (confirmStop ? finish(giveUpAction, "Closing the bar…") : setConfirmStop(true))}
        >
          {confirmStop ? "Tap again: this counts as a miss" : "Stop"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Sending shares the task and your answer with your AI model for judging.</p>
    </section>
  );
}
