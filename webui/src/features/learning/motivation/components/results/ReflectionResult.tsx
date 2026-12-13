// src/features/learning/motivation/components/results/ReflectionResult.tsx
/**
 * Renders the Reflection output as a composed Markdown document: the journaling
 * prompts and the perspective shift.
 */
"use client";

import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { ReflectionResponse } from "../../types";

export function ReflectionResult({ result, onRegenerate }: { result: ReflectionResponse; onRegenerate?: () => void }) {
  const promptsMarkdown =
    result.prompts.length > 0
      ? result.prompts.map((prompt, index) => `${index + 1}. ${prompt}`).join("\n")
      : "_No prompts returned._";

  const sections: string[] = [`## Journaling Prompts\n\n${promptsMarkdown}`];
  if (result.perspective_shift.trim()) {
    sections.push(`## Perspective Shift\n\n${result.perspective_shift}`);
  }

  const markdown = sections.join("\n\n---\n\n");

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <ResultActions getText={() => markdown} filename="reflection-prompts" onRegenerate={onRegenerate} />
        <MarkdownContent content={markdown} />
      </CardContent>
    </Card>
  );
}
