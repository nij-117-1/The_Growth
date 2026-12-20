// src/features/learning/memory-helper/components/results/MemoryProcessResult.tsx
/**
 * Renders the Memory Helper output: the main explanation, one collapsible card
 * per memory hook, and the retention plan as a timeline.
 */
"use client";

import { useMemo, useState } from "react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { MemoryResponse, RetentionStep } from "../../types";
import { toRetentionSteps } from "../../lib/plan";
import { CalendarExport } from "./CalendarExport";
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

interface MemoryProcessResultProps {
  result: MemoryResponse;
  /** Name of the set, used in calendar event titles. */
  setName?: string;
  onRegenerate?: () => void;
  /** True while a new result is being generated. Disables the result actions so a second run cannot start. */
  busy?: boolean;
  /** Called with a step index when its done checkbox changes. Omit to hide the checkboxes. */
  onToggleStep?: (index: number) => void;
}

export function MemoryProcessResult({ result, setName, onRegenerate, busy = false, onToggleStep }: MemoryProcessResultProps) {
  const markdown = buildMemoryMarkdown(result);
  const steps = toRetentionSteps(result.retention_plan);
  const completed = useMemo(() => new Set(result.completed_steps ?? []), [result.completed_steps]);
  // Changing the key remounts the hook cards, so their native <details> pick up the new defaultOpen.
  const [hooksExpanded, setHooksExpanded] = useState(false);
  const [hooksKey, setHooksKey] = useState(0);
  const setHooksOpen = (open: boolean) => {
    setHooksExpanded(open);
    setHooksKey((key) => key + 1);
  };

  // No outer Card: each block is its own card, so there is no box around boxes.
  return (
    <div className="min-w-0 space-y-4">
      <ResultActions getText={() => markdown} filename="memory-hooks" onRegenerate={onRegenerate} disabled={busy} />

      {result.explanation.trim() && (
        <Card>
          <CardContent className="min-w-0 space-y-3 p-4 sm:p-5">
            <h3 className="text-base font-semibold tracking-tight">{explanationTitle(result)}</h3>
            <MarkdownContent content={result.explanation} listen={false} />
          </CardContent>
        </Card>
      )}

      {result.memory_hooks.length > 0 && (
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={() => setHooksOpen(!hooksExpanded)} aria-expanded={hooksExpanded}>
            {hooksExpanded ? "Collapse all" : "Expand all"}
          </Button>
        </div>
      )}

      {/* The "## Memory Hooks" section heading becomes the card title, so no separate label is needed. */}
      <MarkdownContent key={hooksKey} content={buildHooksMarkdown(result)} layout="cards" defaultOpen={hooksExpanded} />

      {steps.length > 0 && (
        <Card>
          <CardContent className="min-w-0 space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold tracking-tight">Retention plan</h3>
              <p className="text-sm font-medium text-muted-foreground sm:text-xs" aria-live="polite">
                {Math.min(completed.size, steps.length)} of {steps.length} done
              </p>
            </div>
            <RetentionPlanList steps={steps} completed={completed} onToggle={onToggleStep} />
            <CalendarExport steps={steps} setName={setName?.trim() || "saved set"} />
          </CardContent>
        </Card>
      )}

      <p className="text-sm text-muted-foreground sm:text-xs">
        AI-generated. Check the hooks against your source before you rely on them.
      </p>
    </div>
  );
}
