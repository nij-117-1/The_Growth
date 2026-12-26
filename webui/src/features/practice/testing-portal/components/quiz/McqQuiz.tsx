// src/features/practice/testing-portal/components/quiz/McqQuiz.tsx
/**
 * Interactive MCQ quiz with instant right/wrong feedback on every option
 * click. Supports "list" (scroll, the default) and "one by one" (step) view
 * modes with a live score. Each answer is saved against its question, so a
 * refresh keeps progress. Every question can be retried on its own, and the
 * whole set can be reset.
 */
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PlusCircle, RefreshCcw, Trophy } from "lucide-react";
import type { McqItem } from "../../types";
import { usePersistedRecord } from "../../hooks/usePersistedRecord";
import { ViewModeToggle, type ViewMode } from "./ViewModeToggle";
import { StepNavigator, type StepStatus } from "./StepNavigator";
import { McqQuestionCard } from "./McqQuestionCard";

interface McqQuizProps {
  questions: McqItem[];
  contextSetting?: string;
  /** Base storage key. Answers are stored under `${storageKey}.answers`. */
  storageKey: string;
  /** Clears the set and returns to the form. */
  onNewSet: () => void;
}

interface SavedAnswer {
  selected: string;
}

const CONFIRM_WINDOW_MS = 4000;

export function McqQuiz({ questions, contextSetting, storageKey, onNewSet }: McqQuizProps) {
  // One question at a time is the default. The list view stays one tap away.
  const [mode, setMode] = useState<ViewMode>("step");
  const [activeIndex, setActiveIndex] = useState(0);
  const [confirmingNewSet, setConfirmingNewSet] = useState(false);
  const saved = usePersistedRecord<SavedAnswer>(`${storageKey}.answers`);
  const { retain, update, updateMany, ready, values } = saved;

  // Drop saved answers for questions that are no longer on screen.
  useEffect(() => {
    if (ready) retain(questions.map((question) => question.question_text));
  }, [ready, questions, retain]);

  const selectedFor = (question: McqItem): string | undefined => values[question.question_text]?.selected;

  const score = questions.reduce(
    (total, question) => total + (selectedFor(question) === question.correct_answer ? 1 : 0),
    0
  );
  const answeredCount = questions.filter((question) => selectedFor(question) !== undefined).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;
  const current = Math.min(activeIndex, Math.max(0, questions.length - 1));

  const statuses: StepStatus[] = questions.map((question) => {
    const selected = selectedFor(question);
    if (selected === undefined) return "unanswered";
    return selected === question.correct_answer ? "correct" : "wrong";
  });

  const handleSelect = (question: McqItem, option: string) =>
    update(question.question_text, { selected: option });

  const handleClear = (question: McqItem) =>
    update(question.question_text, { selected: undefined });

  const handleReset = () =>
    updateMany(questions.map((question) => [question.question_text, { selected: undefined }] as [string, Partial<SavedAnswer>]));

  // Keep the right answers and open only the missed questions again.
  const handleRetryMissed = () => {
    const missed = questions.filter((question) => selectedFor(question) !== question.correct_answer);
    updateMany(missed.map((question) => [question.question_text, { selected: undefined }] as [string, Partial<SavedAnswer>]));
    setActiveIndex(questions.indexOf(missed[0]));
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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <ViewModeToggle mode={mode} onChange={setMode} />
          {answeredCount > 0 && !allAnswered && (
            <Button type="button" variant="ghost" size="sm" onClick={handleReset} className="h-11 gap-2 lg:h-7">
              <RefreshCcw className="h-4 w-4" aria-hidden />
              Reset answers
            </Button>
          )}
        </div>
        <span
          aria-live="polite"
          className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-semibold text-primary"
        >
          {answeredCount === 0 ? `0 of ${questions.length} answered` : `${score} right of ${answeredCount} answered`}
        </span>
      </div>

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
            selected={selectedFor(question)}
            onSelect={(option) => handleSelect(question, option)}
            onClear={() => handleClear(question)}
            contextSetting={contextSetting}
            // In one-by-one mode, an answered card offers the next question right where the reader is.
            onNext={
              mode === "step" && index < questions.length - 1
                ? () => setActiveIndex(index + 1)
                : undefined
            }
          />
        </div>
      ))}

      {allAnswered && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm font-medium">
                <Trophy className="h-5 w-5 text-primary" aria-hidden />
                You answered {score} of {questions.length} correctly.
              </p>
              <div className="flex flex-wrap gap-2">
                {score < questions.length && (
                  <Button type="button" size="sm" onClick={handleRetryMissed} className="h-11 gap-2 lg:h-7">
                    <RefreshCcw className="h-4 w-4" aria-hidden />
                    Retry the {questions.length - score} you missed
                  </Button>
                )}
                <Button type="button" variant="outline" size="sm" onClick={handleReset} className="h-11 lg:h-7">
                  Start over
                </Button>
              </div>
            </div>
            {/* Discarding the set is separate from retrying it, and its confirm names the set. */}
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
                {confirmingNewSet
                  ? `Tap again to discard this set of ${questions.length} question${questions.length === 1 ? "" : "s"}`
                  : "New set"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
