// src/features/practice/testing-portal/components/quiz/McqQuiz.tsx
/**
 * Interactive MCQ quiz.
 * Practice: hints (fewer XP), a wrong pick is not revealed until "Try again" or "Show the answer", and
 * the set is recorded once every question is right or shown. Keys A to D answer, arrows move.
 * Test: one pick per question, a clock from the server, no feedback until the set is finished. The set
 * is finished by the button, when all are answered, or when time runs out (auto, once).
 * Answers are kept on this device, so a reload keeps them. Finishing sends only the answers; the server
 * grades them against its own key.
 */
"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Clock, PlusCircle, RefreshCcw } from "lucide-react";
import type { McqFinished, McqItem, McqResponse } from "../../types";
import { usePersistedRecord } from "../../hooks/usePersistedRecord";
import { clampIndex, optionForKey, stepForKey } from "../../lib/quiz-keys";
import { summarizeQuiz, type AnswerRecord, type Confidence } from "../../lib/quiz-progress";
import { finishMcqSetAction } from "@/features/system/test-mode/actions";
import { isResolved, type GivenAnswer } from "@/features/system/test-mode/lib/grading";
import { formatClock, secondsLeft, WARNING_SECONDS } from "@/features/system/test-mode/lib/time";
import { ViewModeToggle, type ViewMode } from "./ViewModeToggle";
import { StepNavigator, type StepStatus } from "./StepNavigator";
import { McqQuestionCard } from "./McqQuestionCard";
import { SetResultPanel } from "./SetResultPanel";

interface McqQuizProps {
  questions: McqItem[];
  contextSetting?: string;
  /** Base storage key. Answers are stored under `${storageKey}.answers`. */
  storageKey: string;
  /** The saved set this quiz belongs to. */
  session: Pick<McqResponse, "setId" | "mode" | "deadline" | "serverNow" | "skill" | "difficulty" | "finished">;
  /** Clears the set and returns to the form. */
  onNewSet: () => void;
  /** Called with the server's result once the set is finished, so a reload shows it again. */
  onFinished: (finished: McqFinished) => void;
}

const CONFIRM_WINDOW_MS = 4000;

/** Turns what was saved on this device into what the server grades. */
function givenFrom(saved: AnswerRecord | undefined): GivenAnswer {
  return {
    selected: saved?.selected,
    wrongTries: saved?.wrongTries ?? 0,
    hintUsed: Boolean(saved?.hintUsed),
    shown: Boolean(saved?.shown),
  };
}

export function McqQuiz({ questions, contextSetting, storageKey, session, onNewSet, onFinished }: McqQuizProps) {
  const [mode, setMode] = useState<ViewMode>("step");
  const [activeIndex, setActiveIndex] = useState(0);
  const [confirmingNewSet, setConfirmingNewSet] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  // The clock is read in the timer, never during render. Until the first tick no time is shown.
  const [now, setNow] = useState<number | null>(null);
  const saved = usePersistedRecord<AnswerRecord>(`${storageKey}.answers`);
  const { retain, update, updateMany, ready, values } = saved;
  const testMode = session.mode === "test";
  const finished = session.finished ?? null;
  const finishing = useRef(false);
  const autoFinished = useRef(false);

  useEffect(() => {
    if (ready) retain(questions.map((question) => question.question_text));
  }, [ready, questions, retain]);

  // The clock for a test. Time left comes from the deadline the server gave, so a reload keeps it.
  const deadline = session.deadline ? Date.parse(session.deadline) : null;
  const running = testMode && !finished && deadline !== null;
  useEffect(() => {
    if (!running) return;
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, [running]);
  const left = running && deadline !== null && now !== null ? secondsLeft(deadline, now) : null;

  const picked = (question: McqItem) => values[question.question_text]?.selected;
  const answerFor = (question: McqItem) => values[question.question_text];
  const current = clampIndex(activeIndex, questions.length);
  const answeredCount = questions.filter((q) => picked(q) !== undefined).length;
  const resolvedCount = questions.filter((q) => isResolved(q, givenFrom(answerFor(q)))).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;
  const allResolved = questions.length > 0 && resolvedCount === questions.length;
  const progress = summarizeQuiz(questions, values);

  const statuses: StepStatus[] = questions.map((question) => {
    const selected = picked(question);
    if (!finished && testMode) return selected === undefined ? "unanswered" : "answered";
    if (selected === undefined) return answerFor(question)?.shown ? "graded" : "unanswered";
    return selected === question.correct_answer ? "correct" : "wrong";
  });

  /** Sends the answers once. Safe to call again: the server records a set only once. */
  const finish = async () => {
    if (finishing.current || !session.setId || finished) return;
    finishing.current = true;
    setSaving(true);
    setSaveError(null);
    const answers = questions.map((q) => {
      const g = givenFrom(answerFor(q));
      return {
        selected: g.selected as "A" | "B" | "C" | "D" | undefined,
        wrongTries: g.wrongTries,
        hintUsed: g.hintUsed,
        shown: g.shown,
      };
    });
    const result = await finishMcqSetAction({ setId: session.setId, answers });
    finishing.current = false;
    setSaving(false);
    if (result.ok) onFinished(result.data);
    else setSaveError(result.error);
  };

  // A practice set finishes by itself once every question is right or shown. The send is scheduled
  // so the effect only starts it; `finishing` keeps it to one call.
  useEffect(() => {
    if (!ready || testMode || finished || !allResolved || finishing.current) return;
    const go = window.setTimeout(() => void finish(), 0);
    return () => window.clearTimeout(go);
    // finish is rebuilt each render; the ref guard keeps this to one call.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, testMode, finished, allResolved]);

  // A test finishes when every question is answered, or when time runs out. Once.
  useEffect(() => {
    if (!running || autoFinished.current) return;
    if (allAnswered || (left !== null && left <= 0)) {
      // No cleanup here: a tick must not cancel the one send. The ref guard keeps it to one call.
      autoFinished.current = true;
      window.setTimeout(() => void finish(), 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, allAnswered, left]);

  const canPick = (question: McqItem) => {
    // Once finished, only a practice question that was cleared for review can be picked again.
    if (finished) return session.mode === "practice" && picked(question) === undefined;
    return picked(question) === undefined;
  };

  const handleSelect = (question: McqItem, option: string) => {
    if (!canPick(question)) return;
    update(question.question_text, { selected: option });
  };

  const handleTryAgain = (question: McqItem) => {
    const a = answerFor(question);
    if (finished) {
      // Review after a finished practice set: changes nothing recorded, gives no XP.
      update(question.question_text, { selected: undefined, confidence: undefined });
      return;
    }
    update(question.question_text, { selected: undefined, wrongTries: (a?.wrongTries ?? 0) + 1 });
  };

  const handleShowAnswer = (question: McqItem) => update(question.question_text, { shown: true });
  const handleHint = (question: McqItem) => update(question.question_text, { hintUsed: true });
  const handleConfidence = (question: McqItem, confidence: Confidence) => update(question.question_text, { confidence });

  const handleReset = () =>
    updateMany(
      questions.map((question) => [question.question_text, { selected: undefined, confidence: undefined, wrongTries: 0, hintUsed: false, shown: false }] as [string, Partial<AnswerRecord>]),
    );

  // After finishing, the missed ones can be tried again for learning. Nothing new is recorded.
  const handleRetryMissed = () => {
    const missed = questions.filter((q) => picked(q) !== q.correct_answer);
    updateMany(missed.map((q) => [q.question_text, { selected: undefined, confidence: undefined }] as [string, Partial<AnswerRecord>]));
    if (missed[0]) setActiveIndex(questions.indexOf(missed[0]));
  };

  const handleReviewSureWrong = () => {
    const first = progress.sureWrong[0];
    if (first === undefined) return;
    setMode("step");
    setActiveIndex(first);
  };

  // Keys act on the current question in one-by-one mode. Typing in a field is never intercepted.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (mode !== "step" || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    if ((event.target as HTMLElement).closest("input, textarea, select, [contenteditable='true']")) return;
    const question = questions[current];
    if (!question) return;
    const option = optionForKey(event.key);
    if (option && canPick(question)) {
      event.preventDefault();
      handleSelect(question, option);
      return;
    }
    const step = stepForKey(event.key);
    if (step !== 0) {
      event.preventDefault();
      setActiveIndex(clampIndex(current + step, questions.length));
    }
  };

  // Discarding a finished set needs a second tap within a few seconds, like clearing a draft.
  const handleNewSet = () => {
    if (!confirmingNewSet) {
      setConfirmingNewSet(true);
      window.setTimeout(() => setConfirmingNewSet(false), CONFIRM_WINDOW_MS);
      return;
    }
    setConfirmingNewSet(false);
    onNewSet();
  };

  const sureWrongCount = progress.sureWrong.length;
  const practice = !testMode;
  const reviewing = finished !== null && practice;
  const missedCount = questions.filter((q) => picked(q) !== q.correct_answer).length;

  return (
    <div className="flex flex-col gap-4 lg:[&>nav]:static" onKeyDown={handleKeyDown}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <ViewModeToggle mode={mode} onChange={setMode} />
          {practice && answeredCount > 0 && !finished && (
            <Button type="button" variant="ghost" size="sm" onClick={handleReset} className="h-11 gap-2 lg:h-7">
              <RefreshCcw className="h-4 w-4" aria-hidden />
              Reset answers
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {running && left !== null && (
            <span className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm font-semibold tabular-nums">
              <Clock className="h-4 w-4" aria-hidden />
              Time left {formatClock(left)}
            </span>
          )}
          <span aria-live="polite" className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
            {testMode && !finished
              ? `${answeredCount} of ${questions.length} answered`
              : answeredCount === 0
                ? `0 of ${questions.length} answered`
                : `${progress.right} right of ${answeredCount} answered`}
          </span>
        </div>
      </div>

      {running && left !== null && left > 0 && left <= WARNING_SECONDS && (
        <p role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          One minute left. Answers you give now still count until time runs out.
        </p>
      )}

      {mode === "step" && questions.length > 1 && (
        <p className="-mt-2 hidden text-xs text-muted-foreground lg:block">
          Keys: A to D answer the current question, ← → move between questions.
        </p>
      )}

      {mode === "step" && (
        <StepNavigator
          index={current}
          total={questions.length}
          statuses={statuses}
          onJump={setActiveIndex}
          onPrevious={() => setActiveIndex(Math.max(0, current - 1))}
          onNext={() => setActiveIndex(Math.min(questions.length - 1, current + 1))}
        />
      )}

      {questions.map((question, index) => (
        <div key={`${index}:${question.question_text}`} hidden={mode === "step" && index !== current}>
          <McqQuestionCard
            index={index}
            question={question}
            answer={answerFor(question)}
            mode={testMode ? "test" : "practice"}
            finished={finished !== null}
            reviewing={reviewing}
            onSelect={(option) => handleSelect(question, option)}
            onTryAgain={() => handleTryAgain(question)}
            onShowAnswer={() => handleShowAnswer(question)}
            onHint={() => handleHint(question)}
            onConfidence={(level) => handleConfidence(question, level)}
            contextSetting={contextSetting}
            onNext={mode === "step" && index < questions.length - 1 ? () => setActiveIndex(index + 1) : undefined}
          />
        </div>
      ))}

      {testMode && !finished && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
          <p className="text-sm text-muted-foreground">
            {allAnswered ? "All answered. Finishing…" : "One try each. Nothing is shown until you finish."}
          </p>
          <Button type="button" size="sm" onClick={() => void finish()} disabled={saving || !session.setId}>
            {saving ? "Finishing…" : "Finish test"}
          </Button>
        </div>
      )}

      {saveError && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {saveError} Your answers are still here.
        </p>
      )}

      {finished && (
        <SetResultPanel
          finished={finished}
          mode={testMode ? "test" : "practice"}
          hasSubskill={Boolean(session.skill?.subId)}
          saving={saving}
          onSaveAgain={() => void finish()}
        />
      )}

      {(allAnswered || finished) && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium">
                {finished ? "Review" : "You answered"} {progress.right} of {questions.length} correctly.
              </p>
              <div className="flex flex-wrap gap-2">
                {missedCount > 0 && (
                  <Button type="button" size="sm" onClick={handleRetryMissed} className="h-11 gap-2 lg:h-7">
                    <RefreshCcw className="h-4 w-4" aria-hidden />
                    {reviewing ? `Review the ${missedCount} you missed (no XP)` : `Retry the ${missedCount} you missed`}
                  </Button>
                )}
              </div>
            </div>
            {sureWrongCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                <p className="text-sm">
                  You were <strong>sure and wrong</strong> on {sureWrongCount} question{sureWrongCount === 1 ? "" : "s"}. Those are the ones to re-read first.
                </p>
                <Button type="button" variant="outline" size="sm" onClick={handleReviewSureWrong} className="h-11 lg:h-7">
                  Re-read question {progress.sureWrong[0] + 1}
                </Button>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
              <p className="text-xs text-muted-foreground">Done with these questions?</p>
              <Button
                type="button"
                variant={confirmingNewSet ? "destructive" : "ghost"}
                size="sm"
                onClick={handleNewSet}
                className="h-11 gap-2 max-sm:h-auto max-sm:min-h-11 max-sm:whitespace-normal lg:h-7"
              >
                <PlusCircle className="h-4 w-4" aria-hidden />
                {confirmingNewSet ? `Tap again to discard this set of ${questions.length} question${questions.length === 1 ? "" : "s"}` : "New set"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
