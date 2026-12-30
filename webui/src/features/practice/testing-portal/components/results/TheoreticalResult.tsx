// src/features/practice/testing-portal/components/results/TheoreticalResult.tsx
/**
 * Lists generated theoretical questions with "one by one" (default) and "list"
 * view modes. Each card holds the user's answer, its grade and any expert
 * answer, saved against the question text. "Generate more" adds questions
 * without touching the ones already answered.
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
import { StepNavigator, type StepStatus } from "../quiz/StepNavigator";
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

  const current = Math.min(activeIndex, Math.max(0, result.questions.length - 1));

  const statuses: StepStatus[] = result.questions.map((question) => {
    const item = values[question.question_text];
    if (item?.grade) return "graded";
    if (item?.answer?.trim()) return "answered";
    return "unanswered";
  });

  const progress = summarizeTheoreticalProgress(result.questions, values);
  const nextIndex = progress.nextIndex;
  // Step view jumps to the question; list view scrolls to its card.
  const goTo = (index: number) => {
    if (mode === "step") {
      setActiveIndex(index);
      return;
    }
    document.getElementById(`theo-q-${index}`)?.scrollIntoView({ block: "start" });
  };

  return (
    <div className="flex flex-col gap-4 max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:items-center max-sm:[&>*]:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3 max-sm:contents">
        <div className="flex items-center gap-2 max-sm:col-start-1 max-sm:row-start-1">
          <FileQuestion className="h-5 w-5 text-primary" aria-hidden />
          <h2 className="text-lg font-semibold">
            {result.questions.length} question{result.questions.length === 1 ? "" : "s"}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2 max-sm:contents">
          <div className="max-sm:justify-self-start">
            <ViewModeToggle mode={mode} onChange={setMode} />
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-11 lg:h-7 gap-2 max-sm:order-last max-sm:col-span-2 aria-disabled:pointer-events-none aria-disabled:opacity-50"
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
        </div>
      </div>

      {generateMoreError && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive max-sm:order-last max-sm:col-span-2">
          Couldn&apos;t add more questions. {generateMoreError} Your current questions are unchanged.
        </p>
      )}
      <div className="max-sm:!col-start-2 max-sm:!col-end-3 max-sm:row-start-1">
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
      <AiNotice />

      <div className="space-y-2 rounded-lg border border-border bg-card p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium" aria-live="polite">
            {describeTheoreticalProgress(progress)}
          </p>
          {nextIndex !== null && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-11 gap-2 max-sm:w-full lg:h-7"
              onClick={() => goTo(nextIndex)}
            >
              Go to question {nextIndex + 1}
            </Button>
          )}
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div
            className="h-full rounded-full bg-success transition-[width] motion-reduce:transition-none"
            style={{ width: `${progress.total > 0 ? (progress.graded / progress.total) * 100 : 0}%` }}
          />
        </div>
      </div>

      {mode === "step" && (
        <StepNavigator
          index={current}
          total={result.questions.length}
          statuses={statuses}
          onJump={setActiveIndex}
          onPrevious={() => setActiveIndex(Math.max(0, current - 1))}
          onNext={() => setActiveIndex(Math.min(result.questions.length - 1, current + 1))}
        />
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
            onNext={mode === "step" && index < result.questions.length - 1 ? () => setActiveIndex(index + 1) : undefined}
          />
        </div>
      ))}
    </div>
  );
}
