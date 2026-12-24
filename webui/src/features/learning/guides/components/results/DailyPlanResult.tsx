// src/features/learning/guides/components/results/DailyPlanResult.tsx
/**
 * Renders the Daily Study Plan output as a composed Markdown document:
 * objective, gap analysis, structured roadmap, exercise, and resources.
 */
"use client";

import { Button } from "@/components/ui/button";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { DailyPlannerResponse } from "../../types";
import { AiResultNotice } from "./AiResultNotice";

export function DailyPlanResult({
  result,
  onRegenerate,
  busy = false,
  onNext,
}: {
  onNext?: () => void;
  result: DailyPlannerResponse;
  onRegenerate?: () => void;
  busy?: boolean;
}) {
  const sections: string[] = [];

  // The learning objective is the plan's one-line summary, so it leads the result.
  if (result.learning_objective.trim()) {
    sections.push(`## Summary\n\n${result.learning_objective}`);
  }
  if (result.mastery_gap_analysis.trim()) {
    sections.push(`## Mastery Gap Analysis\n\n${result.mastery_gap_analysis}`);
  }
  if (result.structured_roadmap.length > 0) {
    const roadmap = result.structured_roadmap
      .map((step, index) => `${index + 1}. ${step.replace(/^\s*\d+[.)]\s+/, "")}`)
      .join("\n");
    sections.push(`## Structured Roadmap\n\n${roadmap}`);
  } else {
    sections.push("## Structured Roadmap\n\n_No roadmap steps returned._");
  }
  if (result.recommended_exercise.trim()) {
    sections.push(`## Recommended Exercise\n\n${result.recommended_exercise}`);
  }
  if (result.resource_suggestions.trim()) {
    sections.push(`## Resources & Suggestions\n\n${result.resource_suggestions}`);
  }

  const markdown = sections.join("\n\n---\n\n");

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <ResultActions getText={() => markdown} filename="daily-study-plan" onRegenerate={onRegenerate} disabled={busy} />
        <AiResultNotice />
        <MarkdownContent content={markdown} layout="cards" />
        {onNext && (
          <Button type="button" variant="outline" className="h-11 sm:h-11 md:h-8 max-md:h-auto max-md:min-h-11 max-md:w-full max-md:whitespace-normal" onClick={onNext} disabled={busy}>
            Finished this? Plan the next session
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
