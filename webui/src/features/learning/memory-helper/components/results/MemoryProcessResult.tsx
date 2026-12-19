// src/features/learning/memory-helper/components/results/MemoryProcessResult.tsx
/**
 * Renders the Memory Helper output as cards: why the technique works, one card
 * per concept-to-hook mapping, and one card per retention step.
 */
"use client";

import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { MemoryResponse } from "../../types";
import { planAsSteps } from "../../lib/plan";

export function buildMemoryMarkdown(result: MemoryResponse): string {
  const hooksMarkdown = result.memory_hooks
    .map((hook, index) => `### ${index + 1}. ${hook.concept}\n\n${hook.hook}`)
    .join("\n\n");

  const technique = result.technique_used?.trim();
  const sections: string[] = [];
  if (result.explanation.trim()) {
    sections.push(`## ${technique ? `Why ${technique} Works` : "Why This Technique Works"}\n\n${result.explanation}`);
  }
  sections.push(hooksMarkdown ? `## Memory Hooks\n\n${hooksMarkdown}` : "## Memory Hooks\n\n_No memory hooks returned._");
  if (result.retention_plan.trim()) {
    sections.push(`## Retention Plan\n\n${planAsSteps(result.retention_plan)}`);
  }
  return sections.join("\n\n---\n\n");
}

export function MemoryProcessResult({ result, onRegenerate }: { result: MemoryResponse; onRegenerate?: () => void }) {
  const markdown = buildMemoryMarkdown(result);

  // No outer Card: each section is already its own card, so wrapping them in one
  // more box made a large container around smaller ones.
  return (
    <div className="min-w-0 space-y-4">
      <ResultActions getText={() => markdown} filename="memory-hooks" onRegenerate={onRegenerate} />
      <MarkdownContent content={markdown} layout="cards" />
      <p className="text-xs text-muted-foreground">
        AI-generated. Check the hooks against your source before you rely on them.
      </p>
    </div>
  );
}
