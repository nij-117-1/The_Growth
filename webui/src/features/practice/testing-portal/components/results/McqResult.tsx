// src/features/practice/testing-portal/components/results/McqResult.tsx
/**
 * Header + interactive quiz for generated MCQs. The "Generate more" button
 * refills the form's past-questions field with the current questions and
 * generates a fresh batch.
 */
"use client";

import { ListChecks, Loader2, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { McqFinished, McqResponse } from "../../types";
import { McqQuiz } from "../quiz/McqQuiz";
import { AiNotice } from "../AiNotice";

interface McqResultProps {
  result: McqResponse;
  contextSetting?: string;
  /** Base storage key for saved answers. */
  storageKey: string;
  onGenerateMore: () => void;
  isGeneratingMore: boolean;
  /** Why the last "Generate more" failed. The current set is kept. */
  generateMoreError?: string | null;
  /** Clears the set and returns to the form. */
  onNewSet: () => void;
  /** Keeps the server's result on the set, so a reload shows it again. */
  onFinished: (finished: McqFinished) => void;
}

export function McqResult({
  result,
  contextSetting,
  storageKey,
  onGenerateMore,
  isGeneratingMore,
  generateMoreError,
  onNewSet,
  onFinished,
}: McqResultProps) {
  const isTest = result.mode === "test";
  const finished = Boolean(result.finished);
  // Only a practice set that is still open can take more questions.
  const canGenerateMore = !isTest && !finished;
  return (
    <div className="flex flex-col gap-4 max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:items-center max-sm:[&>*]:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3 max-sm:contents">
        <div className="flex items-center gap-2 max-sm:col-start-1 max-sm:row-start-1">
          <ListChecks className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">
            {result.questions.length} question{result.questions.length === 1 ? "" : "s"}
          </h2>
        </div>
        {canGenerateMore && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-11 lg:h-7 gap-2 max-sm:order-last max-sm:col-span-2"
            disabled={isGeneratingMore}
            onClick={onGenerateMore}
          >
            {isGeneratingMore ? (
              <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
            ) : (
              <PlusCircle className="h-4 w-4" />
            )}
            {isGeneratingMore ? "Generating more…" : "Generate more"}
          </Button>
        )}
      </div>
      {generateMoreError && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive max-sm:order-last max-sm:col-span-2">
          Couldn&apos;t add more questions. {generateMoreError} Your current set is unchanged.
        </p>
      )}
      {/* A test's answers stay hidden until the set is finished, so export waits too. */}
      {(!isTest || finished) && (
        <div className="max-sm:!col-start-2 max-sm:!col-end-3 max-sm:row-start-1">
          <ResultActions
            filename="mcq-set"
            getText={() =>
              result.questions
                .map(
                  (q, i) =>
                    `${i + 1}. ${q.question_text}\n\n` +
                    (["A", "B", "C", "D"] as const).map((k) => `   - ${k}. ${q.options[k]}`).join("\n") +
                    `\n\n   **Answer:** ${q.correct_answer}` +
                    (q.explanation ? `\n\n   **Why:** ${q.explanation}` : "")
                )
                .join("\n\n")
            }
          />
        </div>
      )}
      <AiNotice />
      <McqQuiz
        questions={result.questions}
        contextSetting={contextSetting}
        storageKey={storageKey}
        session={result}
        onNewSet={onNewSet}
        onFinished={onFinished}
      />
    </div>
  );
}
