// src/features/learning/memory-helper/components/results/MemoryProcessResult.tsx
/**
 * Renders the Memory Helper output: the main explanation, one collapsible card
 * per memory hook, and the retention plan as a timeline.
 */
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { MemoryResponse, RetentionStep } from "../../types";
import { toRetentionSteps } from "../../lib/plan";
import { planProgress } from "../../lib/progress";
import { CalendarExport } from "./CalendarExport";
import { RetentionPlanList } from "./RetentionPlanList";

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

/** Keeps a hook inside its own card: heading marks and "---" lines would split it. */
const plainBlock = (text: string) => text.replace(/^[ \t]*#{1,6}[ \t]+/gm, "").replace(/^[ \t]*---+[ \t]*$/gm, "");

export function explanationTitle(result: MemoryResponse): string {
  const technique = result.technique_used?.trim();
  return technique ? `Why ${technique} works` : "Why this technique works";
}

/** The hooks as a Markdown section: one "###" item per concept, so each becomes a collapsible card. */
export function buildHooksMarkdown(result: MemoryResponse): string {
  const items = result.memory_hooks
    .map((hook, index) => `### ${index + 1}. ${oneLine(hook.concept)}\n\n${plainBlock(hook.hook)}`)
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
  /** Id of the saved set for this result, or null when it is not saved yet. */
  savedId?: string | null;
}

export function MemoryProcessResult({ result, setName, onRegenerate, busy = false, onToggleStep, savedId = null }: MemoryProcessResultProps) {
  const markdown = buildMemoryMarkdown(result);
  const steps = toRetentionSteps(result.retention_plan);
  const progress = planProgress(steps.length, result.completed_steps);
  const completed = useMemo(() => new Set(result.completed_steps ?? []), [result.completed_steps]);
  // Hooks start open: they are the point of the result. Changing the key remounts the
  // cards, so their native <details> pick up the new defaultOpen.
  const [hooksExpanded, setHooksExpanded] = useState(true);
  const [hooksKey, setHooksKey] = useState(0);
  const setHooksOpen = (open: boolean) => {
    setHooksExpanded(open);
    setHooksKey((key) => key + 1);
  };

  // No outer Card: each block is its own card, so there is no box around boxes.
  return (
    <div className="min-w-0 space-y-4">
      <ResultActions getText={() => markdown} filename="memory-hooks" onRegenerate={onRegenerate} disabled={busy} />

      {result.memory_hooks.length > 0 && (
        // Recall first: hiding the hooks leaves each concept on screen to say the hook from memory.
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="min-w-0 flex-1 text-sm text-muted-foreground sm:text-xs" aria-live="polite">
            {hooksExpanded
              ? "Hooks are shown. Test myself hides them so you can recall each one first."
              : "Hooks are hidden. Say each hook from memory, then open its card to check."}
          </p>
          <Button
            type="button"
            variant={hooksExpanded ? "outline" : "default"}
            className="h-11 gap-2 sm:h-11 md:h-8"
            onClick={() => setHooksOpen(!hooksExpanded)}
            aria-pressed={!hooksExpanded}
          >
            {!hooksExpanded && <Check className="h-4 w-4" aria-hidden />}
            Test myself
          </Button>
        </div>
      )}

      {/* The "## Memory Hooks" section heading becomes the card title, so no separate label is needed. */}
      <MarkdownContent key={hooksKey} content={buildHooksMarkdown(result)} layout="cards" defaultOpen={hooksExpanded} />

      {result.explanation.trim() && (
        <details className="rounded-xl border border-border bg-card">
          <summary className="min-h-11 cursor-pointer px-4 py-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {explanationTitle(result)}
          </summary>
          <div className="min-w-0 px-4 pb-4">
            <MarkdownContent content={result.explanation} listen={false} />
          </div>
        </details>
      )}

      {steps.length > 0 && (
        <Card>
          <CardContent className="min-w-0 space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold tracking-tight">Retention plan</h3>
              <p className="text-sm font-medium text-muted-foreground sm:text-xs" aria-live="polite">
                {progress.done} of {progress.total} done
              </p>
            </div>
            <RetentionPlanList steps={steps} completed={completed} onToggle={onToggleStep} />
            {progress.allDone && (
              <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-success/10 p-3 text-sm">
                <p className="flex items-center gap-2 font-medium">
                  <Check className="h-4 w-4 shrink-0 text-success" aria-hidden />
                  All reviews done.
                </p>
                {savedId ? (
                  <Button asChild variant="outline" className="h-11 sm:h-9">
                    <Link href={`/remember/memory-revision/${savedId}`}>Test yourself on this set</Link>
                  </Button>
                ) : (
                  <p className="text-muted-foreground">Save the set to test yourself on it later.</p>
                )}
              </div>
            )}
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
