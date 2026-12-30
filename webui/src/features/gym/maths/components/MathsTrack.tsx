"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: a level map (three rungs per topic) instead of
// equal cards, the next action in a side panel on desktop and on top on a phone, a centred one-question view,
// and an end-of-round summary screen.
/** Maths track: starting check, one topic at a time, typed answers, worked steps, then a similar one. */
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { saveMathsRoundAction } from "../actions";
import { dueKinds, suggestedTopic, type MathsProgress } from "../lib/progress";
import { checkRound, nextQuestion, readRound, startRound, type Kind, type Mode, type Round } from "../lib/round";
import { QuestionCard } from "./QuestionCard";
import { RoundSummary, type Summary } from "./RoundSummary";
import { TrackHome } from "./TrackHome";

const random = () => crypto.getRandomValues(new Uint32Array(1))[0];
const noSubscribe = () => () => {};

export function MathsTrack({ initial, due, owner }: { initial: MathsProgress; due: Kind[]; owner: string }) {
  const [progress, setProgress] = useState(initial);
  const [waiting, setWaiting] = useState(due);
  const [round, setRound] = useState<Round | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const top = useRef<HTMLDivElement>(null);
  // An unfinished round is kept in this tab, so leaving the page does not lose the answers.
  const storeKey = `maths-round:${owner}`;
  const stored = useSyncExternalStore(
    noSubscribe,
    () => {
      try {
        return sessionStorage.getItem(storeKey);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const paused = round ? null : readRound(stored);
  const [, setDiscarded] = useState(0);
  const suggestion = suggestedTopic(progress);

  const keep = (value: Round | null) => {
    try {
      if (value) sessionStorage.setItem(storeKey, JSON.stringify(value));
      else sessionStorage.removeItem(storeKey);
    } catch {
      // Storage can be blocked. The round still works; it just cannot be resumed.
    }
  };
  const show = (value: Round) => {
    keep(value);
    setRound(value);
  };
  const toTop = () => requestAnimationFrame(() => top.current?.scrollIntoView({ block: "nearest" }));

  const start = (mode: Mode) => {
    const fresh = startRound(crypto.randomUUID(), mode, progress, waiting, random());
    if (!fresh) return;
    setSummary(null);
    show(fresh);
    toTop();
  };

  const save = async (done: Round, before: MathsProgress) => {
    setSummary({ round: done, before, state: "saving" });
    const result = await saveMathsRoundAction({ id: done.id, mode: done.mode, answers: done.answers }).catch(() => ({ ok: false as const }));
    if (result.ok) {
      keep(null);
      setProgress(result.progress);
      setWaiting(dueKinds(result.progress, new Date()));
    }
    setSummary((current) => (current?.round.id === done.id ? { ...current, state: result.ok ? "saved" : "failed" } : current));
  };

  const next = () => {
    if (!round) return;
    const following = nextQuestion(round, random());
    if (following) return show(following);
    setRound(null);
    toTop();
    if (round.answers.length) return void save(round, progress);
    keep(null);
    setSummary({ round, before: progress, state: "saved" });
  };

  const discard = () => {
    keep(null);
    setRound(null);
    setDiscarded((n) => n + 1);
  };

  return (
    <div ref={top} className="mx-auto w-full max-w-5xl space-y-4">
      <header>
        <nav aria-label="Back" className="text-sm">
          <Link href="/think" className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-6">
            ← Think
          </Link>
        </nav>
        <h1 className="text-2xl font-bold tracking-tight">Maths</h1>
        {!round && !summary && <p className="text-sm text-muted-foreground">One topic at a time. Type your answer. Paper is allowed, and there is no timer.</p>}
      </header>

      {round ? (
        <QuestionCard
          key={`${round.id}:${round.index}`}
          round={round}
          onType={(typed) => show({ ...round, typed })}
          onHint={() => show({ ...round, hinted: true })}
          onCheck={() => show(checkRound(round))}
          onNext={next}
          onPause={() => setRound(null)}
          onDiscard={discard}
        />
      ) : summary ? (
        <RoundSummary
          summary={summary}
          progress={progress}
          suggestion={suggestion}
          onRetry={() => void save(summary.round, summary.before)}
          onStart={start}
          onBack={() => setSummary(null)}
        />
      ) : (
        <TrackHome
          progress={progress}
          waiting={waiting}
          suggestion={suggestion}
          paused={paused}
          onStart={start}
          onResume={() => paused && setRound(paused)}
          onDiscard={discard}
        />
      )}
    </div>
  );
}
