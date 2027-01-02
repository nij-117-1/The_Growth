// src/features/practice/testing-portal/components/results/McqResult.tsx
/**
 * The generated MCQ set. Its toolbar (in McqQuiz) holds the view, the count and the actions, so the
 * page uses one row above the questions. "Generate more" adds questions in practice.
 */
"use client";

import { Loader2, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { McqResponse } from "../../types";
import { McqQuiz } from "../quiz/McqQuiz";
import type { McqSetApi } from "../../hooks/useMcqSet";
import type { McqMode } from "../../lib/mcq-rules";
import { AiNotice } from "../AiNotice";

interface McqResultProps {
  result: McqResponse;
  contextSetting?: string;
  /** Practice or test. A test cannot be extended with more questions. */
  mode: McqMode;
  /** The server-held set: answers, reveals and finishing. */
  saved: McqSetApi;
  onGenerateMore: () => void;
  isGeneratingMore: boolean;
  /** Why the last "Generate more" failed. The current set is kept. */
  generateMoreError?: string | null;
  /** Clears the set and returns to the form. */
  onNewSet: () => void;
}

export function McqResult({
  result,
  contextSetting,
  mode,
  saved,
  onGenerateMore,
  isGeneratingMore,
  generateMoreError,
  onNewSet,
}: McqResultProps) {
  const actions = (
    <>
      {mode === "practice" && (
        <Button type="button" size="sm" variant="outline" className="h-11 gap-2 lg:h-8" disabled={isGeneratingMore} onClick={onGenerateMore}>
          {isGeneratingMore ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden /> : <PlusCircle className="h-4 w-4" aria-hidden />}
          {isGeneratingMore ? "Generating more…" : "Generate more"}
        </Button>
      )}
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
      <AiNotice />
    </>
  );

  return (
    <div className="flex flex-col gap-4">
      {generateMoreError && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Couldn&apos;t add more questions. {generateMoreError} Your current set is unchanged.
        </p>
      )}
      <McqQuiz questions={result.questions} contextSetting={contextSetting} mode={mode} saved={saved} onNewSet={onNewSet} actions={actions} />
    </div>
  );
}
