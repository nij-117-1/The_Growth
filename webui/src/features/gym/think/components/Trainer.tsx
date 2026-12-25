"use client";
/** The one trainer screen: start, answer, read why, next, summary. Answers are checked by code. */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { finishDrillAction, recordResultAction } from "../actions";
import { buildQuestion, DRILLS, SKILL_NAMES, type DrillId } from "../lib/drills";
import { checkDigits, cleanDigits } from "../lib/focus";
import { describeSkill, levelsOf, record, type Progress } from "../lib/progress";
import { seconds, speedRows, type Answered, type SpeedRow } from "../lib/speed";
import { isTimedKind, MAX_ANSWER_MS, type Question, type Skill, type TimedKind } from "../lib/types";
import { FigureView } from "./FigureView";

interface Round {
  seed: number;
  index: number;
  question: Question;
  level: number;
  /** Picked option; stays null for typed answers. */
  chosen: number | null;
  /** Set once answered. */
  given: Answered | null;
  results: Answered[];
}

const TIMED_NAMES: Record<TimedKind, string> = { maths: "Mental maths", estimate: "Estimates", spot: "Spotting letters" };

const focusOnMount = (node: HTMLElement | null) => node?.focus();

/** Shows the thing to remember, then hides it. */
function Study({ study, untimed, onDone }: { study: NonNullable<Question["study"]>; untimed: boolean; onDone: () => void }) {
  useEffect(() => {
    if (untimed) return;
    const timer = window.setTimeout(onDone, study.ms);
    return () => window.clearTimeout(timer);
  }, [study, untimed, onDone]);
  return (
    <div className="space-y-4">
      <p ref={focusOnMount} tabIndex={-1} className="font-medium outline-none">
        Remember this{untimed ? "" : ` (hides after ${Math.round(study.ms / 1000)} seconds)`}.
      </p>
      <FigureView figure={study.figure} />
      <Button className="h-11 w-full sm:w-auto" onClick={onDone}>
        Hide and answer
      </Button>
    </div>
  );
}

/** Typed answer for digit memory. */
function Recall({ expected, promptId, answered, onAnswer }: { expected: string; promptId: string; answered: boolean; onAnswer: (correct: boolean, at: number) => void }) {
  const [value, setValue] = useState("");
  const empty = !cleanDigits(value);
  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!answered && !empty) onAnswer(checkDigits(value, expected), event.timeStamp);
      }}
    >
      <label htmlFor="think-digits" className="block text-sm font-medium">
        Your digits
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="think-digits"
          ref={focusOnMount}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-describedby={promptId}
          value={value}
          readOnly={answered}
          maxLength={40}
          onChange={(event) => setValue(event.target.value)}
          className="h-11 w-full min-w-0 rounded-lg border-2 border-border bg-background px-3 font-mono text-lg tracking-widest outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-1"
        />
        {!answered && (
          <Button type="submit" className="h-11" disabled={empty}>
            Check
          </Button>
        )}
      </div>
    </form>
  );
}

/** Accuracy first, then time: a time is never shown on its own. */
function SpeedSummary({ rows }: { rows: SpeedRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.kind} className="text-sm">
          <span className="font-medium">{TIMED_NAMES[row.kind]}:</span> {row.right} of {row.total} right
          {row.medianMs === null
            ? ". No time shown without a right answer."
            : `, median ${seconds(row.medianMs)} per right answer${row.usualMs === null ? "." : ` (your usual: ${seconds(row.usualMs)}).`}`}
        </li>
      ))}
    </ul>
  );
}

export function Trainer({ drill, initial }: { drill: DrillId; initial: Progress }) {
  const info = DRILLS[drill];
  const skills: readonly Skill[] = info.skills;
  const [progress, setProgress] = useState(initial);
  const [round, setRound] = useState<Round | null>(null);
  const [studying, setStudying] = useState(false);
  const [untimed, setUntimed] = useState(false);
  const [timed, setTimed] = useState(false);
  const [unsaved, setUnsaved] = useState(false);
  const [done, setDone] = useState<{ results: Answered[]; rows: SpeedRow[] } | null>(null);
  /** Progress when the session started, for "your usual". */
  const before = useRef(initial);
  /** When the answer controls appeared. */
  const shownAt = useRef(0);
  const seed = round?.seed;
  const index = round?.index;
  useEffect(() => {
    if (!studying) shownAt.current = performance.now();
  }, [seed, index, studying]);
  const endStudy = useCallback(() => setStudying(false), []);

  const show = (seed: number, index: number, from: Progress, results: Answered[]) => {
    const question = buildQuestion(drill, seed, index, levelsOf(from));
    setStudying(Boolean(question.study));
    setRound({ seed, index, question, level: from[question.skill].level, chosen: null, given: null, results });
  };

  const start = () => {
    setDone(null);
    before.current = progress;
    show(crypto.getRandomValues(new Uint32Array(1))[0], 0, progress, []);
  };

  /** `at` is the event time, on the same clock as performance.now(). */
  const submit = (correct: boolean, chosen: number | null, at: number) => {
    if (!round || round.given) return;
    const { skill, kind } = round.question;
    const ms = Math.min(MAX_ANSWER_MS, Math.max(1, Math.round(at - shownAt.current)));
    const given = { skill, kind, correct, ms };
    setProgress((old) => record(old, skill, correct, timed && isTimedKind(kind) ? { kind, ms } : undefined));
    setRound({ ...round, chosen, given, results: [...round.results, given] });
    void recordResultAction({ skill, kind, correct, ms, timed })
      .then((result) => setUnsaved(!result.ok))
      .catch(() => setUnsaved(true));
  };

  const next = () => {
    if (!round) return;
    if (round.index + 1 < info.length) return show(round.seed, round.index + 1, progress, round.results);
    const correct = round.results.filter((r) => r.correct).length;
    void finishDrillAction({ id: crypto.randomUUID(), drill, correct, total: round.results.length })
      .then((result) => setUnsaved(!result.ok))
      .catch(() => setUnsaved(true));
    setDone({ results: round.results, rows: timed ? speedRows(round.results, before.current) : [] });
    setRound(null);
  };

  const question = round?.question;
  const given = round?.given;
  const answered = Boolean(given);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <nav aria-label="Back" className="text-sm">
        <Link href="/gym/think" className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-6">
          ← Think
        </Link>
      </nav>
      <header>
        <h1 className="text-2xl font-bold tracking-tight">{info.title}</h1>
        <p className="text-sm text-muted-foreground">{info.blurb}</p>
      </header>

      {!round && (
        <section className="space-y-4 rounded-xl border bg-card p-4">
          {done && (
            <div ref={focusOnMount} tabIndex={-1} className="space-y-2 outline-none">
              <p className="text-lg font-semibold">
                Done: {done.results.filter((r) => r.correct).length} of {done.results.length} right.
              </p>
              {done.rows.length > 0 && <SpeedSummary rows={done.rows} />}
            </div>
          )}
          <dl className="space-y-2">
            {skills.map((skill) => (
              <div key={skill} className="flex flex-wrap justify-between gap-x-4">
                <dt className="font-medium">{SKILL_NAMES[skill]}</dt>
                <dd className="text-sm text-muted-foreground">{describeSkill(progress[skill])}</dd>
              </div>
            ))}
          </dl>
          {skills.includes("focus") && (
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" className="size-5 accent-primary" checked={untimed} onChange={(e) => setUntimed(e.target.checked)} />
              No time limit on memory questions (I will hide them myself)
            </label>
          )}
          {(skills.includes("number") || skills.includes("focus")) && (
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
              Timed mode: show how long maths, estimate and letter-spotting answers take (no countdown)
            </label>
          )}
          <Button className="h-11 w-full sm:w-auto" onClick={start}>
            {done ? "Go again" : `Start ${info.length} questions`}
          </Button>
          <p className="text-xs text-muted-foreground">
            Questions get harder when you do well and easier when you do not. This trains these specific skills. It is not an IQ test.
          </p>
        </section>
      )}

      {round && question && (
        <section className="space-y-4 rounded-xl border bg-card p-4" aria-label="Question">
          <p className="text-sm text-muted-foreground">
            Question {round.index + 1} of {info.length} · {SKILL_NAMES[question.skill]} · level {round.level}
          </p>
          {studying && question.study ? (
            <Study key={`${round.seed}-${round.index}`} study={question.study} untimed={untimed} onDone={endStudy} />
          ) : (
            <div key={`${round.seed}-${round.index}`} className="space-y-4">
              <h2 id="think-prompt" ref={question.recall === undefined ? focusOnMount : undefined} tabIndex={-1} className="font-semibold outline-none">
                {question.prompt}
              </h2>
              {question.figure && <FigureView figure={question.figure} />}
              {question.recall !== undefined ? (
                <Recall expected={question.recall} promptId="think-prompt" answered={answered} onAnswer={(correct, at) => submit(correct, null, at)} />
              ) : (
              <ul className="grid grid-cols-2 gap-3">
                {question.options.map((option, i) => {
                  const isAnswer = answered && i === question.answer;
                  const isWrong = answered && i === round.chosen && !isAnswer;
                  return (
                    <li key={i} className="min-w-0">
                      <button
                        type="button"
                        onClick={(event) => submit(i === question.answer, i, event.timeStamp)}
                        aria-disabled={answered || undefined}
                        className={`flex h-full min-h-14 w-full flex-col items-center justify-center gap-1 rounded-lg border-2 p-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          isAnswer ? "border-primary bg-accent" : isWrong ? "border-destructive" : "border-border"
                        } ${answered ? "cursor-default" : "hover:bg-accent"}`}
                      >
                        {option.figure ? <FigureView figure={option.figure} /> : <span className="break-words">{option.text}</span>}
                        {(isAnswer || isWrong) && (
                          <span className="flex items-center gap-1 text-xs font-medium">
                            {isAnswer ? <Check className="size-4" aria-hidden="true" /> : <X className="size-4" aria-hidden="true" />}
                            {isAnswer ? "Correct answer" : "Your answer"}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
              )}
              <div role="status" className="space-y-1">
                {given && (
                  <>
                    <p className="font-semibold">
                      {given.correct ? "Right." : "Not quite."}
                      {timed && isTimedKind(given.kind) && ` Answered in ${seconds(given.ms)}.`}
                    </p>
                    <p className="text-sm text-muted-foreground">{question.explain}</p>
                  </>
                )}
              </div>
              {answered && (
                <Button ref={focusOnMount} className="h-11 w-full sm:w-auto" onClick={next}>
                  {round.index + 1 < info.length ? "Next question" : "See result"}
                </Button>
              )}
            </div>
          )}
        </section>
      )}

      {unsaved && (
        <p role="alert" className="text-sm text-destructive">
          Your latest result could not be saved. You can keep practising.
        </p>
      )}
    </div>
  );
}
