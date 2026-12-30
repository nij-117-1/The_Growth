// src/features/practice/testing-portal/components/results/SolverResult.tsx
/**
 * Shows the solver's chosen option, the reasoning behind it, and (when the
 * user picked an option themselves) whether their pick was right.
 */
"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, SearchCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { McqSolverResponse } from "../../types";
import { reasoningMarkdown } from "../../lib/reasoning";
import { AiNotice } from "../AiNotice";

interface SolverResultProps {
  result: McqSolverResponse;
  /** Option text by letter, so the result can show what the correct option says. */
  options?: Partial<Record<string, string>>;
  /** Runs the solver again with the inputs now in the form. */
  onRegenerate?: () => void;
  regenerating?: boolean;
  /** Clears the form for the next question. Asked for with a second press, since it clears the question. */
  onNext?: () => void;
  nextDisabled?: boolean;
}

export function SolverResult({ result, options, onRegenerate, regenerating = false, onNext, nextDisabled = false }: SolverResultProps) {
  const [confirmNext, setConfirmNext] = useState(false);
  const picked = result.user_choice;
  const pickedRight = picked === result.correct_option;
  const correctText = options?.[result.correct_option]?.trim();

  return (
    <Card>
      <CardContent className="space-y-4 p-5 max-sm:p-4">
        <div className="flex flex-wrap items-center gap-3">
          <SearchCheck className="h-5 w-5 text-primary" aria-hidden />
          <h2 className="text-lg font-semibold">Solution</h2>
          <span className="inline-flex items-center rounded-full border border-success/30 bg-success/10 px-3 py-1 text-sm font-semibold text-success">
            Correct option: {result.correct_option}
          </span>
          {correctText && <p className="min-w-0 text-sm font-medium">{correctText}</p>}
        </div>

        {picked && (
          <p
            className={
              pickedRight
                ? "flex items-center gap-1.5 text-sm font-medium text-success"
                : "flex items-center gap-1.5 text-sm font-medium text-destructive"
            }
          >
            {pickedRight ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <XCircle className="h-4 w-4" aria-hidden />}
            {pickedRight
              ? `You picked ${picked}. That is correct.`
              : `You picked ${picked}. The correct option is ${result.correct_option}.`}
          </p>
        )}

        <MarkdownContent content={reasoningMarkdown(result.reasoning)} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AiNotice />
          <ResultActions
            filename="mcq-solution"
            getText={() =>
              `**Correct option:** ${result.correct_option}\n\n${reasoningMarkdown(result.reasoning)}`
            }
            onRegenerate={onRegenerate}
            regenerateDisabled={regenerating}
          />
        </div>
        {onNext && (
          <div className="flex flex-col gap-2 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {confirmNext ? "This clears the question and options. Press again to start a new question." : "Done with this one?"}
            </p>
            <Button
              type="button"
              variant={confirmNext ? "destructive" : "outline"}
              className="h-11 w-full gap-2 sm:h-9 sm:w-auto"
              disabled={nextDisabled}
              onClick={() => {
                if (!confirmNext) {
                  setConfirmNext(true);
                  return;
                }
                setConfirmNext(false);
                onNext();
              }}
              onBlur={() => setConfirmNext(false)}
            >
              {confirmNext ? "Clear and start new" : "Next question"}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
