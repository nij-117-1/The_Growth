// src/features/practice/testing-portal/components/results/AnswerResult.tsx
/**
 * Renders a generated Subject Matter Expert answer with its key concepts,
 * copy and download actions, and an AI-generated notice.
 */
"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { AnswerResponse } from "../../types";
import { AiNotice } from "../AiNotice";

interface AnswerResultProps {
  result: AnswerResponse;
  /** Runs the answer again with the inputs now in the form. */
  onRegenerate?: () => void;
  regenerating?: boolean;
  /** Asks a likely follow-up question. The list is hidden without it. */
  onAsk?: (question: string) => void;
}

export function AnswerResult({ result, onRegenerate, regenerating = false, onAsk }: AnswerResultProps) {
  // Answers with sections open as cards. Short ones read as one document.
  const sectioned = /^##\s/m.test(result.answer_text);
  const followUps = (result.follow_up_questions ?? []).slice(0, 3);
  const body = (
    <>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" aria-hidden />
            <h2 className="text-lg font-semibold">Expert Answer</h2>
          </div>
          {result.question && (
            <p className="break-words text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Question:</span> {result.question}
            </p>
          )}
        </div>
        <MarkdownContent content={result.answer_text} layout={sectioned ? "cards" : "prose"} />
        {result.key_concepts_covered.length > 0 && (
          <Disclosure className="max-lg:[&>summary]:min-h-11" title={`Key concepts (${result.key_concepts_covered.length})`}>
            <ul className="list-disc space-y-1 pl-5">
              {result.key_concepts_covered.map((concept) => (
                <li key={concept}>{concept}</li>
              ))}
            </ul>
          </Disclosure>
        )}
        {onAsk && followUps.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground">They might ask next</h3>
            <div className="flex flex-col items-start gap-2">
              {followUps.map((question) => (
                <Button
                  key={question}
                  type="button"
                  variant="outline"
                  className="h-auto min-h-11 justify-start whitespace-normal py-2 text-left lg:h-auto lg:min-h-8"
                  disabled={regenerating}
                  onClick={() => onAsk(question)}
                >
                  {question}
                </Button>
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
    </>
  );

  // Sectioned answers are already cards, so they are not wrapped in another one.
  if (sectioned) return <div className="space-y-4">{body}</div>;
  return (
    <Card>
      <CardContent className="space-y-4 p-5 max-sm:p-4">{body}</CardContent>
    </Card>
  );
}
