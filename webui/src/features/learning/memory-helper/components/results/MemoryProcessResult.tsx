// src/features/learning/memory-helper/components/results/MemoryProcessResult.tsx
/**
 * Renders the Memory Helper output: the main explanation, one collapsible card
 * per memory hook, and the retention plan as a timeline.
 */
"use client";

import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { MemoryResponse, RetentionStep } from "../../types";
import { toRetentionSteps } from "../../lib/plan";
import { RetentionPlanList } from "./RetentionPlanList";

export function explanationTitle(result: MemoryResponse): string {
  const technique = result.technique_used?.trim();
  return technique ? `Why ${technique} works` : "Why this technique works";
}

/** The hooks as a Markdown section: one "###" item per concept, so each becomes a collapsible card. */
export function buildHooksMarkdown(result: MemoryResponse): string {
  const items = result.memory_hooks
    .map((hook, index) => `### ${index + 1}. ${hook.concept}\n\n${hook.hook}`)
    .join("\n\n");
  return items ? `## Memory Hooks\n\n${items}` : "## Memory Hooks\n\n_No memory hooks returned._";
}

/** The plan as a Markdown section: one "###" item per review step. */
export function buildPlanMarkdown(steps: RetentionStep[]): string {
  const items = steps.map((step, index) => `### ${index + 1}. ${step.when}\n\n${step.task}`).join("\n\n");
  return `## Retention Plan\n\n${items}`;
}

/** Full Markdown for the copy and download actions. */
export function buildMemoryMarkdown(result: MemoryResponse): string {
  const sections: string[] = [];
  if (result.explanation.trim()) sections.push(`## ${explanationTitle(result)}\n\n${result.explanation}`);
  sections.push(buildHooksMarkdown(result));
  const steps = toRetentionSteps(result.retention_plan);
  if (steps.length > 0) sections.push(buildPlanMarkdown(steps));
  return sections.join("\n\n---\n\n");
}

export function MemoryProcessResult({ result, onRegenerate }: { result: MemoryResponse; onRegenerate?: () => void }) {
  const markdown = buildMemoryMarkdown(result);
  const steps = toRetentionSteps(result.retention_plan);

  // No outer Card: each block is its own card, so there is no box around boxes.
  return (
    <div className="min-w-0 space-y-4">
      <ResultActions getText={() => markdown} filename="memory-hooks" onRegenerate={onRegenerate} />

      {result.explanation.trim() && (
        <Card>
          <CardContent className="min-w-0 space-y-3 p-4 sm:p-5">
            <h3 className="text-base font-semibold tracking-tight">{explanationTitle(result)}</h3>
            <MarkdownContent content={result.explanation} listen={false} />
          </CardContent>
        </Card>
      )}

      <div>
        <p className="mb-2 text-sm font-semibold">Memory hooks</p>
        <MarkdownContent content={buildHooksMarkdown(result)} layout="cards" />
      </div>

      {steps.length > 0 && (
        <Card>
          <CardContent className="min-w-0 space-y-4 p-4 sm:p-5">
            <h3 className="text-base font-semibold tracking-tight">Retention plan</h3>
            <RetentionPlanList steps={steps} />
          </CardContent>
        </Card>
      )}

      <p className="text-xs text-muted-foreground">
        AI-generated. Check the hooks against your source before you rely on them.
      </p>
    </div>
  );
}
