// src/features/learning/tutor/components/results/TutorResult.tsx
/**
 * Renders the Adaptive Tutor output as a composed Markdown document: the
 * adapted explanation, the concept analogy, and the follow-up feedback question.
 */
"use client";

import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { TutorResponse } from "../../types";

interface TutorResultProps {
  result: TutorResponse;
  /** Re-asks the same question as a new version. Omit when no question was stored. */
  onRegenerate?: () => void;
  busy?: boolean;
}

export function TutorResult({ result, onRegenerate, busy = false }: TutorResultProps) {
  const sections: string[] = [];
  if (result.adapted_explanation.trim()) {
    sections.push(`## Adapted Explanation\n\n${result.adapted_explanation.trim()}`);
  }
  if (result.concept_analogy.trim()) {
    sections.push(`## Concept Analogy\n\n${result.concept_analogy.trim()}`);
  }
  if (result.tutor_feedback.trim()) {
    sections.push(
      `## Your Turn\n\n> ${result.tutor_feedback.trim().replace(/\n/g, "\n> ")}`
    );
  }

  const markdown = sections.join("\n\n---\n\n");

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <ResultActions
          getText={() => markdown}
          filename="tutor-explanation"
          onRegenerate={onRegenerate}
          disabled={busy}
        />
        <p className="text-xs text-muted-foreground">
          AI-generated. Your question, persona, and settings were sent to the AI model. Check important facts against your course material.
        </p>
        <MarkdownContent content={markdown} />
      </CardContent>
    </Card>
  );
}
