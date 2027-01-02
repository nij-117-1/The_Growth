// src/features/practice/testing-portal/components/quiz/McqQuiz.tsx
/**
 * The MCQ set on screen. The server holds the answers and the answer key (see useMcqSet).
 * Practice: each answer is checked at once, a wrong one can be tried again, and the set is sent
 * in when the person is done. Test: one try, answers can be changed until it is sent in or time
 * is up, and nothing is shown until the end.
 * One-by-one mode: A to D answer the current question and the arrow keys move between questions.
 */
"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Clock, PlusCircle, RefreshCcw, Trophy } from "lucide-react";
import type { McqItem } from "../../types";
import type { McqMode } from "../../lib/mcq-rules";
import { answerRules, withReveals, type McqSetApi } from "../../hooks/useMcqSet";
import { clampIndex, optionForKey, stepForKey } from "../../lib/quiz-keys";
import { summarizeQuiz, type Confidence } from "../../lib/quiz-progress";
import { ViewModeToggle, type ViewMode } from "./ViewModeToggle";
import { QuestionSelector, type StepStatus } from "./QuestionSelector";
import { McqQuestionCard } from "./McqQuestionCard";
import { McqTestSummary } from "./McqTestSummary";

export interface McqQuizProps {
  /** The questions as the server sent them. Answers come from `saved.reveals`. */
  questions: McqItem[];
  contextSetting?: string;
  mode: McqMode;
  /** The server-held set: answers, reveals, finishing and the test clock. */
  saved: McqSetApi;
  /** Leaves this set and returns to the form. */
  onNewSet: () => void;
  /** Actions that share the toolbar row (generate more, copy, download). */
  actions?: ReactNode;
}

const CONFIRM_WINDOW_MS = 4000;

/** m:ss for the test clock. */
function formatLeft(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function McqQuiz({ questions: raw, contextSetting, mode, saved, onNewSet, actions }: McqQuizProps) {
  const test = mode === "test";
  // One question at a time is the default. The list view stays one tap away.
  const [view, setView] = useState<ViewMode>("step");
  const [activeIndex, setActiveIndex] = useState(0);
  const [confirmingNewSet, setConfirmingNewSet] = useState(false);
  const { values, reveals, allAnswered, finished, outcome, remainingMs, update, updateMany, finish } = saved;

  const questions = withReveals(raw, reveals);
  const selectedFor = (question: McqItem): string | undefined => values[question.question_text]?.selected;
  const answeredCount = raw.filter((question) => selectedFor(question) !== undefined).length;
  const progress = summarizeQuiz(questions, values);
  const score = finished && outcome ? outcome.right : progress.right;
  const current = clampIndex(activeIndex, questions.length);
  const rootRef = useRef<HTMLDivElement>(null);
  // A test that is sent in (or timed out) opens its summary: every question, the answer and the right one.
  const summary = test && finished && outcome !== null;

  const statuses: StepStatus[] = questions.map((question) => {
    const selected = selectedFor(question);
    if (selected === undefined) return "unanswered";
    // Test answers are not checked until the end, so they only show as answered.
    if (!reveals[question.question_text]) return "answered";
    return selected === question.correct_answer ? "correct" : "wrong";
  });

  const handleSelect = (question: McqItem, option: string) => update(question.question_text, { selected: option });
  const handleConfidence = (question: McqItem, confidence: Confidence) => update(question.question_text, { confidence });
  const handleClear = (question: McqItem) => update(question.question_text, { selected: undefined, confidence: undefined });

  const handleReset = () =>
    updateMany(
      raw
        .filter((question) => selectedFor(question) !== undefined)
        .map((question) => [question.question_text, { selected: undefined, confidence: undefined }] as [string, Partial<{ selected: string; confidence: Confidence }>]),
    );

  // Clears only the wrong answers, so each one can be tried again. Each try again counts as help.
  const wrongOnes = questions.filter((question) => selectedFor(question) !== undefined && selectedFor(question) !== question.correct_answer);
  const handleRetryMissed = () => {
    if (wrongOnes.length === 0) return;
    updateMany(wrongOnes.map((question) => [question.question_text, { selected: undefined, confidence: undefined }] as [string, Partial<{ selected: string; confidence: Confidence }>]));
    setActiveIndex(questions.indexOf(wrongOnes[0]));
  };

  // Show the first wrong answer that was marked "sure", one question at a time.
  const handleReviewSureWrong = () => {
    const first = progress.sureWrong[0];
    if (first === undefined) return;
    setView("step");
    setActiveIndex(first);
  };

  // Moving question: when the reader had scrolled past the top of the quiz, bring it back into view.
  const goTo = (next: number) => {
    setActiveIndex(clampIndex(next, questions.length));
    window.requestAnimationFrame(() => {
      const el = rootRef.current;
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
    });
  };

  // Keys act on the current question in one-by-one mode. Typing in a field is never intercepted.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (view !== "step" || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    if ((event.target as HTMLElement).closest("input, textarea, select, [contenteditable='true']")) return;
    const question = questions[current];
    if (!question) return;
    const option = optionForKey(event.key);
    const canAnswer = !finished && (test || selectedFor(question) === undefined);
    if (option && canAnswer) {
      event.preventDefault();
      handleSelect(question, option);
      return;
    }
    const step = stepForKey(event.key);
    if (step !== 0) {
      event.preventDefault();
      goTo(current + step);
    }
  };

  // Discarding a set needs a second tap within a few seconds, like clearing a draft.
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
  const total = questions.length;
  // Footer: Reset (practice, before the set is sent), the keys hint, and New set (once the set is done).
  const showReset = !test && !finished && answeredCount > 0 && !allAnswered;
  const showKeys = view === "step" && !summary && total > 1;
  const showNewSet = !test || finished;
  const footerHasContent = showReset || showKeys || showNewSet;
  const pill = finished && outcome
    ? `${outcome.right} right of ${outcome.total}`
    : test
      ? `${answeredCount} of ${total} answered`
      : answeredCount === 0
        ? `0 of ${total} answered`
        : `${score} right of ${answeredCount} answered`;

  return (
    // On desktop the step bar sits under the question instead of pinned to the window bottom, where it hid options C and D at 768px tall. Phones keep it pinned for thumbs.
    <div ref={rootRef} className="flex scroll-mt-(--sticky-top) flex-col gap-4" onKeyDown={handleKeyDown}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {!summary && <ViewModeToggle mode={view} onChange={setView} />}
          {test && !finished && (
            <Button type="button" size="sm" onClick={finish} className="h-11 gap-2 lg:h-9">
              Submit test
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
            <span aria-live="polite">{pill}</span>
            {remainingMs !== null && !finished && (
              <>
                <span aria-hidden className="text-primary/40">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums text-foreground" aria-live="off">
                  <Clock className="h-4 w-4" aria-hidden />
                  {formatLeft(remainingMs)} left
                </span>
              </>
            )}
          </span>
          {actions}
        </div>
      </div>
      {view === "step" && !summary && (
        <QuestionSelector index={current} total={total} statuses={statuses} onJump={goTo} />
      )}

      {finished && outcome && !test && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <p className="flex items-center gap-2 text-sm font-medium">
              <Trophy className="h-5 w-5 text-primary" aria-hidden />
              Set saved. You got {outcome.right} of {outcome.total} right.
            </p>
            <p className="text-sm text-muted-foreground">The result is saved. To try these again, make a new set.</p>
          </CardContent>
        </Card>
      )}

      {!finished && !test && allAnswered && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm font-medium">
                <Trophy className="h-5 w-5 text-primary" aria-hidden />
                You answered {score} of {total} correctly on the first try.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={finish} className="h-11 lg:h-9">
                  Finish and save
                </Button>
                {wrongOnes.length > 0 && (
                  <Button type="button" variant="outline" size="sm" onClick={handleRetryMissed} className="h-11 gap-2 lg:h-9">
                    <RefreshCcw className="h-4 w-4" aria-hidden />
                    Try again on the {wrongOnes.length} you missed
                  </Button>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">Each try again counts as help, which lowers the XP for this set.</p>
            {sureWrongCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                <p className="text-sm">
                  You were <strong>sure and wrong</strong> on {sureWrongCount} question{sureWrongCount === 1 ? "" : "s"}.
                  Those are the ones to re-read first.
                </p>
                <Button type="button" variant="outline" size="sm" onClick={handleReviewSureWrong} className="h-11 gap-2 max-sm:h-auto max-sm:min-h-11 max-sm:whitespace-normal lg:h-9">
                  Re-read question {progress.sureWrong[0] + 1}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {!summary && questions.map((question, index) => {
        const rules = answerRules(mode, finished, selectedFor(question) !== undefined);
        return (
          <div key={`${index}:${question.question_text}`} hidden={view === "step" && index !== current}>
            <McqQuestionCard
              index={index}
              question={question}
              selected={selectedFor(question)}
              confidence={values[question.question_text]?.confidence}
              onSelect={(option) => handleSelect(question, option)}
              onConfidence={(level) => handleConfidence(question, level)}
              onClear={() => handleClear(question)}
              contextSetting={contextSetting}
              reveal={rules.reveal}
              changeable={rules.changeable}
              practiceActions={rules.practiceActions}
              // In one-by-one mode the card carries Back and Next, so the reader moves without going to the top.
              navigation={
                view === "step"
                  ? { isFirst: index === 0, isLast: index === total - 1, onPrevious: () => goTo(index - 1), onNext: () => goTo(index + 1) }
                  : undefined
              }
            />
          </div>
        );
      })}

      {summary && <McqTestSummary questions={questions} selectedFor={selectedFor} outcome={outcome} />}

      {/* A test can be left to time, but not thrown away: a new set would be a second try. */}
      {footerHasContent && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-3">
            {showReset && (
              <Button type="button" variant="ghost" size="sm" onClick={handleReset} className="h-11 gap-2 lg:h-9">
                <RefreshCcw className="h-4 w-4" aria-hidden />
                Reset answers
              </Button>
            )}
            {showKeys && <p className="hidden text-xs text-muted-foreground lg:block">Keys: A to D answer, ← → move between questions.</p>}
          </div>
          {showNewSet && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs text-muted-foreground">Done with these questions?</p>
              <Button
                type="button"
                variant={confirmingNewSet ? "destructive" : "ghost"}
                size="sm"
                onClick={handleNewSet}
                className="h-11 gap-2 max-sm:h-auto max-sm:min-h-11 max-sm:whitespace-normal lg:h-9"
              >
                <PlusCircle className="h-4 w-4" aria-hidden />
                {confirmingNewSet ? `Tap again to discard this set of ${total} question${total === 1 ? "" : "s"}` : "New set"}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
