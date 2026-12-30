"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: marks for the set across the top, number keys
// pick answers, level ladders on the start panel, and missed questions can be looked back at when the set ends.
/** The one trainer screen: start, answer, read why, next, summary. Answers are checked by code. */
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStoredText } from "@/features/gym/components/useStoredText";
import { finishDrillAction, recordResultAction } from "../actions";
import { buildQuestion, DRILLS, SKILL_NAMES, type DrillId } from "../lib/drills";
import { describeSkill, levelsOf, record, type Progress } from "../lib/progress";
import { seconds, speedRows, type Answered } from "../lib/speed";
import { isTimedKind, MAX_ANSWER_MS, type Question, type Skill } from "../lib/types";
import { FigureView } from "./FigureView";
import { focusOnMount, Recall, SetMarks, Study } from "./QuestionParts";
import { SessionResult, type Finished, type Missed } from "./SessionResult";
import { SkillLadder } from "./SkillLadder";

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
  missed: Missed[];
}

export function Trainer({ drill, initial }: { drill: DrillId; initial: Progress }) {
  const info = DRILLS[drill];
  const skills: readonly Skill[] = info.skills;
  const [progress, setProgress] = useState(initial);
  const [round, setRound] = useState<Round | null>(null);
  const [studying, setStudying] = useState(false);
  // Kept on this device, so a chosen way of practising does not have to be ticked every time.
  const [untimedPref, setUntimed] = useStoredText("think.untimed");
  const [timedPref, setTimed] = useStoredText("think.timed");
  const untimed = untimedPref === "1";
  const timed = timedPref === "1";
  const [unsaved, setUnsaved] = useState(false);
  const [done, setDone] = useState<Finished | null>(null);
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

  const show = (seed: number, index: number, from: Progress, results: Answered[], missed: Missed[]) => {
    const question = buildQuestion(drill, seed, index, levelsOf(from));
    setStudying(Boolean(question.study));
    setRound({ seed, index, question, level: from[question.skill].level, chosen: null, given: null, results, missed });
  };

  const start = () => {
    setDone(null);
    before.current = progress;
    show(crypto.getRandomValues(new Uint32Array(1))[0], 0, progress, [], []);
  };

  /** `at` is the event time, on the same clock as performance.now(). */
  const submit = (correct: boolean, chosen: number | null, at: number, typed?: string) => {
    if (!round || round.given) return;
    const { skill, kind } = round.question;
    const ms = Math.min(MAX_ANSWER_MS, Math.max(1, Math.round(at - shownAt.current)));
    const given = { skill, kind, correct, ms };
    setProgress((old) => record(old, skill, correct, timed && isTimedKind(kind) ? { kind, ms } : undefined));
    const missed = correct ? round.missed : [...round.missed, { question: round.question, chosen, typed }];
    setRound({ ...round, chosen, given, results: [...round.results, given], missed });
    void recordResultAction({ skill, kind, correct, ms, timed })
      .then((result) => setUnsaved(!result.ok))
      .catch(() => setUnsaved(true));
  };

  const next = () => {
    if (!round) return;
    if (round.index + 1 < info.length) return show(round.seed, round.index + 1, progress, round.results, round.missed);
    const correct = round.results.filter((r) => r.correct).length;
    void finishDrillAction({ id: crypto.randomUUID(), drill, correct, total: round.results.length })
      .then((result) => setUnsaved(!result.ok))
      .catch(() => setUnsaved(true));
    setDone({ results: round.results, rows: timed ? speedRows(round.results, before.current) : [], missed: round.missed, before: before.current });
    setRound(null);
  };

  const question = round?.question;
  const given = round?.given;
  const answered = Boolean(given);

  /** Number keys pick an option while the focus is in the question. */
  const onKey = (event: KeyboardEvent) => {
    if (studying || answered || !question || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof HTMLInputElement) return;
    const i = Number(event.key) - 1;
    if (!Number.isInteger(i) || i < 0 || i >= question.options.length) return;
    event.preventDefault();
    submit(i === question.answer, i, event.timeStamp);
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">{info.title}</h1>
        <p className="text-sm text-muted-foreground">{info.blurb}</p>
      </header>

      {!round && (
        <section className="space-y-4 rounded-xl border bg-card p-4">
          {done && <SessionResult drill={drill} done={done} progress={progress} onAgain={start} />}
          <dl className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
            {skills.map((skill) => (
              <div key={skill} className="flex min-w-0 flex-col gap-1 rounded-lg border p-3">
                <dt className="font-medium">{SKILL_NAMES[skill]}</dt>
                <dd className="text-sm text-muted-foreground">{describeSkill(progress[skill])}</dd>
                <dd className="mt-auto pt-1">
                  <SkillLadder progress={progress[skill]} />
                </dd>
              </div>
            ))}
          </dl>
          {!done && (
            <Button className="h-11 w-full text-base" onClick={start}>
              Start {info.length} questions
            </Button>
          )}
          {skills.includes("focus") && (
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={untimed} onChange={(e) => setUntimed(e.target.checked ? "1" : "")} />
              No time limit on memory questions (I will hide them myself)
            </label>
          )}
          {(skills.includes("number") || skills.includes("focus")) && (
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={timed} onChange={(e) => setTimed(e.target.checked ? "1" : "")} />
              Timed mode: show how long maths, estimate and letter-spotting answers take (no countdown)
            </label>
          )}
          <p className="text-xs text-muted-foreground">
            Questions get harder when you do well and easier when you do not. This trains these specific skills. It is not an IQ test.
          </p>
        </section>
      )}

      {round && question && (
        <section className="space-y-4 rounded-xl border bg-card p-4" aria-label="Question" onKeyDown={onKey}>
          <SetMarks length={info.length} current={round.index} results={round.results.map((r) => r.correct)} />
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
                <Recall expected={question.recall} promptId="think-prompt" answered={answered} onAnswer={(correct, typed, at) => submit(correct, null, at, typed)} />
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
                        className={`relative flex h-full min-h-14 w-full flex-col items-center justify-center gap-1 rounded-lg border-2 p-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          isAnswer ? "border-primary bg-accent" : isWrong ? "border-destructive" : "border-border"
                        } ${answered ? "cursor-default" : "hover:bg-accent"}`}
                      >
                        <span aria-hidden="true" className="absolute left-2 top-1 text-xs text-muted-foreground pointer-coarse:hidden">
                          {i + 1}
                        </span>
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
              {!answered && question.recall === undefined && (
                <p className="text-xs text-muted-foreground pointer-coarse:hidden">Press 1 to {question.options.length} to answer.</p>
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
