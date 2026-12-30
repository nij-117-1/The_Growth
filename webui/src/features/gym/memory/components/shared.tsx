"use client";
/** Pieces every exercise uses: focus on phase change, the study clock, saving and the result. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { recordRoundAction } from "../actions";
import { EXERCISES, type Activity } from "../lib/exercises";
import { MAX_LEVEL, nextLevel } from "../lib/levels";
import type { RecentRound } from "../lib/next";
import type { Score } from "../lib/score";

export const focusOnMount = (node: HTMLElement | null) => node?.focus();

export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <nav aria-label="Back" className="text-sm">
      <Link href={href} className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-6">
        ← {label}
      </Link>
    </nav>
  );
}

export function StudyClock() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return <p className="text-sm tabular-nums text-muted-foreground">Study time: {seconds}s. Take as long as you like.</p>;
}

export interface Outcome {
  score: Score;
  ms: number;
  /** The level this round was played at. */
  level: number;
}

/** Saves a finished round and keeps the level up to date on screen. */
export function useRounds(activity: Activity, initialLevel: number) {
  const [level, setLevel] = useState(initialLevel);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [save, setSave] = useState<"saving" | "saved" | "failed">("saved");

  const send = (done: Outcome) => {
    setSave("saving");
    const { correct, total } = done.score;
    void recordRoundAction({ activity, correct, total, ms: done.ms })
      .then((result) => setSave(result.ok ? "saved" : "failed"))
      .catch(() => setSave("failed"));
  };

  const finish = (score: Score, ms: number) => {
    const done = { score, ms: Math.round(ms), level };
    setOutcome(done);
    setLevel(nextLevel(level, score.correct, score.total));
    send(done);
  };

  return { level, outcome, save, finish, clear: () => setOutcome(null), retry: () => outcome && send(outcome) };
}

/** The last few rounds as score bars, newest first. Text carries the meaning; the bar is decoration. */
export function RecentRounds({ rounds, latestLabel = "last" }: { rounds: RecentRound[]; latestLabel?: string }) {
  if (rounds.length === 0) return <p className="text-sm text-muted-foreground">No rounds yet. Your first round sets your level.</p>;
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">Recent rounds</p>
      <ul className="space-y-1.5">
        {rounds.map((round, i) => {
          const pct = round.total > 0 ? Math.round((round.correct / round.total) * 100) : 0;
          return (
            <li key={i} className="grid grid-cols-[8.5rem_1fr] items-center gap-3 text-sm">
              <span className="tabular-nums whitespace-nowrap">
                {round.correct} of {round.total}
                {i === 0 && <span className="text-muted-foreground"> ({latestLabel})</span>}
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Result({
  outcome,
  level,
  save,
  labels,
  history,
  next,
  onRetry,
  onAgain,
}: {
  outcome: Outcome;
  level: number;
  save: "saving" | "saved" | "failed";
  /** A label for each mark, for example the place or position. */
  labels?: string[];
  /** Earlier rounds of this drill, newest first. The round just finished is added on top here. */
  history?: RecentRound[];
  /** The drill to try next, shown as a link. Left out where there is no drill to suggest. */
  next?: Activity;
  onRetry: () => void;
  onAgain: () => void;
}) {
  const { score, ms } = outcome;
  const change = level > outcome.level ? `Up to level ${level}.` : level < outcome.level ? `Down to level ${level}.` : `Staying at level ${level}${level === MAX_LEVEL ? ", the top level" : ""}.`;
  const nextInfo = next ? EXERCISES[next] : null;
  return (
    <div className="space-y-4">
      <div role="status">
        <h2 ref={focusOnMount} tabIndex={-1} className="text-lg font-semibold outline-none">
          {score.correct} of {score.total} right
        </h2>
        <p className="text-sm text-muted-foreground">
          Recall took {Math.max(1, Math.round(ms / 1000))}s. {change}
        </p>
        {save === "saved" && <p className="text-xs text-muted-foreground">Saved to your progress.</p>}
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {score.marks.map((mark, i) => (
          <li key={i} className={`flex min-w-0 items-start gap-2 rounded-lg border p-2 ${mark.ok ? "border-border" : "border-destructive"}`}>
            {mark.ok ? <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : <X className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />}
            <span className="min-w-0 break-words text-sm">
              {labels?.[i] && <span className="block text-xs text-muted-foreground">{labels[i]}</span>}
              <span className="font-medium">{mark.expected}</span>
              <span className="block text-xs text-muted-foreground">
                {mark.ok ? "Right" : mark.typed ? `Missed. You typed "${mark.typed}"` : "Missed"}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {score.extra.length > 0 && <p className="break-words text-sm text-muted-foreground">Not on the list: {score.extra.join(", ")}</p>}
      <RecentRounds rounds={[{ correct: score.correct, total: score.total }, ...(history ?? [])].slice(0, 5)} latestLabel="just now" />
      {save === "failed" && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
          This result could not be saved.
          <Button variant="outline" className="h-11" onClick={onRetry}>
            Try saving again
          </Button>
        </div>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button className="h-11 w-full sm:w-auto" onClick={onAgain} disabled={save === "saving"}>
          {save === "saving" ? "Saving…" : "Again"}
        </Button>
        {nextInfo && (
          <Link href={nextInfo.href} className={buttonVariants({ variant: "outline", className: "h-11 w-full sm:w-auto" })}>
            Next: {nextInfo.title}
          </Link>
        )}
      </div>
    </div>
  );
}
