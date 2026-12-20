// src/features/practice/testing-portal/components/results/AnswerResult.tsx
/**
 * Renders a generated Subject Matter Expert answer with its key concepts,
 * copy and download actions, and an AI-generated notice.
 */
"use client";

import { Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { AnswerResponse } from "../../types";
import { AiNotice } from "../AiNotice";

interface AnswerResultProps {
  result: AnswerResponse;
  /** Runs the answer again with the inputs now in the form. */
  onRegenerate?: () => void;
  regenerating?: boolean;
}

export function AnswerResult({ result, onRegenerate, regenerating = false }: AnswerResultProps) {
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" aria-hidden />
          <h2 className="text-lg font-semibold">Expert Answer</h2>
        </div>
        <MarkdownContent content={result.answer_text} />
        {result.key_concepts_covered.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground">Key concepts covered</h3>
            <div className="flex flex-wrap gap-2">
              {result.key_concepts_covered.map((concept) => (
                <span
                  key={concept}
                  className="rounded-full border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium"
                >
                  {concept}
                </span>
              ))}
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AiNotice />
          <ResultActions
            filename="expert-answer"
            getText={() =>
              result.key_concepts_covered.length > 0
                ? `${result.answer_text}\n\n**Key concepts:** ${result.key_concepts_covered.join(", ")}`
                : result.answer_text
            }
            onRegenerate={onRegenerate}
            regenerateDisabled={regenerating}
          />
        </div>
      </CardContent>
    </Card>
  );
}
