// src/features/practice/testing-portal/components/results/TheoreticalResult.tsx
/**
 * Lists generated theoretical questions with "one by one" (default) and "list"
 * view modes. Each card holds the user's answer, its grade and any expert
 * answer, saved against the question text. "Generate more" adds questions
 * without touching the ones already answered.
 *
 * Layout follows the v3.2 standard (MCQ is the reference): one toolbar row with
 * the count, progress pill, view toggle, and actions; the question selector is
 * collapsed at the top; Back and Next sit in the question card.
 */
"use client";

import { useEffect, useState } from "react";
import { FileQuestion, Loader2, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AnswerResponse, TheoreticalItem, TheoreticalResponse } from "../../types";
import type { GradingResponse } from "@/features/practice/grader/types";
import { usePersistedRecord } from "../../hooks/usePersistedRecord";
import { TheoreticalQuestionCard } from "./TheoreticalQuestionCard";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { ViewModeToggle, type ViewMode } from "../quiz/ViewModeToggle";
import { QuestionSelector, type StepStatus } from "../quiz/QuestionSelector";
import { AiNotice } from "../AiNotice";
import { describeTheoreticalProgress, summarizeTheoreticalProgress } from "../../lib/theoretical-progress";

/** What is saved for each question. */
export interface TheoreticalSaved {
  answer: string;
  grade: GradingResponse;
  expert: AnswerResponse;
}

interface TheoreticalResultProps {
  result: TheoreticalResponse;
  contextSetting: string;
  difficultyLevel: string;
  /** Base storage key. Items are stored under `${storageKey}.items`. */
  storageKey: string;
  onGenerateMore: () => void;
  isGeneratingMore: boolean;
  /** Why the last "Generate more" failed. The current questions are kept. */
  generateMoreError?: string | null;
}

export function TheoreticalResult({
  result,
  contextSetting,
  difficultyLevel,
  storageKey,
  onGenerateMore,
  isGeneratingMore,
  generateMoreError,
}: TheoreticalResultProps) {
  // One question at a time is the default, matching the MCQ quiz. The list view stays one tap away.
  const [mode, setMode] = useState<ViewMode>("step");
  const [activeIndex, setActiveIndex] = useState(0);
  const saved = usePersistedRecord<TheoreticalSaved>(`${storageKey}.items`);
  const { retain, update, ready, values } = saved;

  // Drop saved items for questions that are no longer on screen.
  useEffect(() => {
    if (ready) retain(result.questions.map((question) => question.question_text));
  }, [ready, result.questions, retain]);

  const total = result.questions.length;
  const current = Math.min(activeIndex, Math.max(0, total - 1));

  const statuses: StepStatus[] = result.questions.map((question) => {
    const item = values[question.question_text];
    if (item?.grade) return "graded";
    if (item?.answer?.trim()) return "answered";
    return "unanswered";
  });

  const progress = summarizeTheoreticalProgress(result.questions, values);
  const pill = describeTheoreticalProgress(progress);

  return (
    <div className="flex flex-col gap-4 max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:items-center max-sm:[&>*]:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3 max-sm:contents">
        <div className="flex flex-wrap items-center gap-2 max-sm:col-start-1 max-sm:row-start-1">
          <FileQuestion className="h-5 w-5 text-primary" aria-hidden />
          <h2 className="text-lg font-semibold">
            {total} question{total === 1 ? "" : "s"}
          </h2>
          {pill && (
            <span aria-live="polite" className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
              {pill}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 max-sm:contents">
          <div className="max-sm:justify-self-start">
            <ViewModeToggle mode={mode} onChange={setMode} />
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-11 gap-2 max-sm:order-last max-sm:col-span-2 aria-disabled:pointer-events-none aria-disabled:opacity-50 lg:h-9"
            // aria-disabled, not disabled: a disabled button drops keyboard focus while it runs.
            aria-disabled={isGeneratingMore || undefined}
            onClick={() => {
              if (!isGeneratingMore) onGenerateMore();
            }}
          >
            {isGeneratingMore ? (
              <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
            ) : (
              <PlusCircle className="h-4 w-4" aria-hidden />
            )}
            {isGeneratingMore ? "Generating more…" : "Generate more"}
          </Button>
          <div className="max-sm:col-start-2 max-sm:row-start-1 max-sm:justify-self-end">
            <ResultActions
              filename="theoretical-questions"
              getText={() =>
                result.questions
                  .map(
                    (q, i) =>
                      `${i + 1}. ${q.question_text}\n\n   **Focus:** ${q.focus_area}\n   **Criteria:** ${q.evaluation_criteria}`
                  )
                  .join("\n\n")
              }
            />
          </div>
        </div>
      </div>

      {generateMoreError && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive max-sm:order-last max-sm:col-span-2">
          Couldn&apos;t add more questions. {generateMoreError} Your current questions are unchanged.
        </p>
      )}
      <AiNotice />

      {mode === "step" && total > 0 && (
        <QuestionSelector index={current} total={total} statuses={statuses} onJump={setActiveIndex} />
      )}

      {result.questions.map((question: TheoreticalItem, index) => (
        <div key={`${index}:${question.question_text}`} id={`theo-q-${index}`} hidden={mode === "step" && index !== current}>
          <TheoreticalQuestionCard
            index={index}
            question={question}
            contextSetting={contextSetting}
            difficultyLevel={difficultyLevel}
            expectedLevel={difficultyLevel}
            saved={values[question.question_text]}
            onSave={(patch) => update(question.question_text, patch)}
            // Back and Next sit in the card, and only in the one-by-one view.
            navigation={
              mode === "step"
                ? {
                    isFirst: index === 0,
                    isLast: index === total - 1,
                    onPrevious: () => setActiveIndex(Math.max(0, current - 1)),
                    onNext: () => setActiveIndex(Math.min(total - 1, current + 1)),
                  }
                : undefined
            }
          />
        </div>
      ))}
    </div>
  );
}
