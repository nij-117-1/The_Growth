// src/features/learning/memory-helper/components/results/MemoryProcessResult.tsx
/**
 * Renders the Memory Helper output as a composed Markdown document: why the
 * technique works, the concept-to-hook mappings, and the retention plan.
 */
"use client";

import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { MemoryResponse } from "../../types";

export function MemoryProcessResult({ result, onRegenerate }: { result: MemoryResponse; onRegenerate?: () => void }) {
  const hooksMarkdown = result.memory_hooks
    .map((hook, index) => `### ${index + 1}. ${hook.concept}\n\n${hook.hook}`)
    .join("\n\n");

  const sections: string[] = [];
  if (result.explanation.trim()) {
    sections.push(`## Why This Technique Works\n\n${result.explanation}`);
  }
  sections.push(
    hooksMarkdown
      ? `## Memory Hooks\n\n${hooksMarkdown}`
      : "## Memory Hooks\n\n_No memory hooks returned._"
  );
  if (result.retention_plan.trim()) {
    sections.push(`## Retention Plan\n\n${result.retention_plan}`);
  }

  const markdown = sections.join("\n\n---\n\n");

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <ResultActions getText={() => markdown} filename="memory-hooks" onRegenerate={onRegenerate} />
        <MarkdownContent content={markdown} />
      </CardContent>
    </Card>
  );
}
