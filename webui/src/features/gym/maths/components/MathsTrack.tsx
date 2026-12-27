"use client";
/** Maths track: starting check, one topic at a time, typed answers, worked steps, then a similar one. */
import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createRng } from "../../think/lib/rng";
import { saveMathsRoundAction } from "../actions";
import { suggestedTopic, type MathsAnswer, type MathsProgress } from "../lib/progress";
import { isRight, makeQuestion, MATHS_LEVELS, parseAnswer, TOPIC_INFO, TOPICS, type MathsQuestion, type Topic } from "../lib/topics";

const ROUND = 6;
type Mode = Topic | "placement" | "review";
type Kind = { topic: Topic; level: number; repeat?: boolean };

interface Round {
  id: string;
  mode: Mode;
  queue: Kind[];
  index: number;
  question: MathsQuestion;
  typed: string;
  checked: boolean | null;
  answers: MathsAnswer[];
}

const focusOnMount = (node: HTMLElement | null) => node?.focus();
const random = () => crypto.getRandomValues(new Uint32Array(1))[0];
const ask = (kind: Kind) => makeQuestion(createRng(random()), kind.topic, kind.level);

export function MathsTrack({ initial, due }: { initial: MathsProgress; due: Kind[] }) {
  const [progress, setProgress] = useState(initial);
  const [waiting, setWaiting] = useState(due);
  const [round, setRound] = useState<Round | null>(null);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");
  const unsaved = useRef<Parameters<typeof saveMathsRoundAction>[0] | null>(null);
  const suggestion = suggestedTopic(progress);

  const start = (mode: Mode) => {
    const queue: Kind[] =
      mode === "placement"
        ? TOPICS.map((topic) => ({ topic, level: 2 }))
        : mode === "review"
          ? waiting.slice(0, ROUND)
          : Array.from({ length: ROUND }, () => ({ topic: mode, level: progress.topics[mode].level }));
    if (!queue.length) return;
    setDone("");
    setHint("");
    setRound({ id: crypto.randomUUID(), mode, queue, index: 0, question: ask(queue[0]), typed: "", checked: null, answers: [] });
  };

  const save = async (input: Parameters<typeof saveMathsRoundAction>[0]) => {
    setError("");
    const result = await saveMathsRoundAction(input).catch(() => ({ ok: false as const }));
    if (!result.ok) {
      unsaved.current = input;
      return setError("This round could not be saved.");
    }
    unsaved.current = null;
    setProgress(result.progress);
    if (input.mode === "review") setWaiting((list) => list.slice(input.answers.length));
  };

  const check = (event: React.FormEvent) => {
    event.preventDefault();
    if (!round || round.checked !== null) return;
    if (parseAnswer(round.typed) === null) return setHint("Type a number, such as 12, 0.5 or 3/4.");
    setHint("");
    const correct = isRight(round.typed, round.question.answer);
    const item = round.queue[round.index];
    // A similar one follows a miss, once. It is practice, so it is not counted again.
    const queue = !correct && !item.repeat && round.mode !== "placement" ? [...round.queue.slice(0, round.index + 1), { ...item, repeat: true }, ...round.queue.slice(round.index + 1)] : round.queue;
    setRound({ ...round, queue, checked: correct, answers: item.repeat ? round.answers : [...round.answers, { topic: item.topic, level: item.level, correct }] });
  };

  const next = () => {
    if (!round) return;
    const index = round.index + 1;
    if (index < round.queue.length) return setRound({ ...round, index, question: ask(round.queue[index]), typed: "", checked: null });
    const right = round.answers.filter((a) => a.correct).length;
    setDone(`Done: ${right} of ${round.answers.length} right.`);
    setRound(null);
    void save({ id: round.id, mode: round.mode, answers: round.answers });
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <nav aria-label="Back" className="text-sm">
        <Link href="/think" className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-6">
          ← Think
        </Link>
      </nav>
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Maths</h1>
        <p className="text-sm text-muted-foreground">One topic at a time. Type your answer. Paper is allowed, and there is no timer.</p>
      </header>

      {round ? (
        <section className="max-w-2xl space-y-4 rounded-xl border bg-card p-4" aria-label="Question">
          <p className="text-sm text-muted-foreground">
            Question {round.index + 1} of {round.queue.length} · {TOPIC_INFO[round.question.topic].title} · level {round.question.level}
            {round.queue[round.index].repeat ? " · a similar one" : ""}
          </p>
          <div key={round.index} className="space-y-4">
            <h2 id="maths-prompt" className="font-semibold">{round.question.prompt}</h2>
            {round.question.data && (
              <ul className="font-mono text-sm">
                {round.question.data.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
            <form onSubmit={check} className="flex flex-col gap-2 sm:flex-row" autoComplete="off">
              <Input
                ref={focusOnMount}
                aria-label={`Your answer ${round.question.unit}`}
                aria-describedby="maths-prompt"
                placeholder={round.question.unit || "Your answer"}
                value={round.typed}
                readOnly={round.checked !== null}
                maxLength={20}
                onChange={(e) => setRound({ ...round, typed: e.target.value })}
                className="h-11 text-base"
              />
              {round.checked === null && (
                <Button type="submit" className="h-11">
                  Check
                </Button>
              )}
            </form>
            {hint && <p role="alert" className="text-sm text-destructive">{hint}</p>}
            <div role="status" className="space-y-1 text-sm">
              {round.checked !== null && (
                <>
                  <p className="text-base font-semibold">{round.checked ? "Right." : `Not quite. The answer is ${Math.round(round.question.answer * 1000) / 1000}.`}</p>
                  <ol className="list-inside list-decimal text-muted-foreground">
                    {round.question.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </>
              )}
            </div>
            {round.checked !== null && (
              <div className="flex flex-wrap gap-2">
                <Button ref={focusOnMount} className="h-11" onClick={next}>
                  {round.index + 1 < round.queue.length ? "Next question" : "Finish"}
                </Button>
              </div>
            )}
          </div>
          <Button variant="ghost" className="h-11" onClick={() => setRound(null)}>
            Stop without saving
          </Button>
        </section>
      ) : (
        <>
          {done && <p ref={focusOnMount} tabIndex={-1} role="status" className="font-semibold outline-none">{done}</p>}
          {error && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
              {error}
              <Button variant="outline" className="h-11" onClick={() => unsaved.current && void save(unsaved.current)}>
                Try saving again
              </Button>
            </div>
          )}
          <section className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">{progress.placed ? `Next: ${TOPIC_INFO[suggestion].title}` : "Where should you start?"}</h2>
              <p className="text-sm text-muted-foreground">
                {progress.placed ? `${ROUND} questions at level ${progress.topics[suggestion].level}.` : `${TOPICS.length} questions, about 3 minutes. Guessing wrong is fine.`}
              </p>
            </div>
            <Button className="h-11" onClick={() => start(progress.placed ? suggestion : "placement")}>
              {progress.placed ? "Start" : "Find my starting point"}
            </Button>
          </section>
          {waiting.length > 0 && (
            <Button variant="outline" className="h-11" onClick={() => start("review")}>
              Try missed ones again ({waiting.length} due)
            </Button>
          )}
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TOPICS.map((topic) => {
              const t = progress.topics[topic];
              return (
                <li key={topic} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => start(topic)}
                    className="flex h-full min-h-11 w-full flex-col gap-1 rounded-xl border bg-card p-4 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="font-semibold">{TOPIC_INFO[topic].title}</span>
                    <span className="text-sm text-muted-foreground">{TOPIC_INFO[topic].blurb}</span>
                    <span className="mt-auto text-xs text-muted-foreground">{t.answered ? `Level ${t.level} of ${MATHS_LEVELS}` : "Not tried yet"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="flex flex-wrap gap-4 text-sm">
            {progress.placed && (
              <Button variant="link" className="h-11 px-0" onClick={() => start("placement")}>
                Redo the starting check
              </Button>
            )}
            <Link href="/gym/progress" className="inline-flex min-h-11 items-center underline underline-offset-4">
              My progress
            </Link>
          </p>
          <p className="text-xs text-muted-foreground">This progress is not tied to a skill. It is shared across all your skills, because maths practice is general.</p>
        </>
      )}
    </div>
  );
}
