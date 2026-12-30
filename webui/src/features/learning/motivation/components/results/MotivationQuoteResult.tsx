// src/features/learning/motivation/components/results/MotivationQuoteResult.tsx
/**
 * Renders the Motivational Quote output as a composed Markdown document: the
 * quote blockquote, attribution, and the actionable micro-insight.
 */
"use client";

import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { MotivationResponse } from "../../types";
import { SaveToNotesButton } from "../SaveToNotesButton";
import { quoteTypeOptions } from "../../lib/options";

export function MotivationQuoteResult({ result, onRegenerate }: { result: MotivationResponse; onRegenerate?: () => void }) {
  const sections: string[] = [];
  // Results saved before the source field existed: a non-empty insight means the AI wrote it.
  const isAi = result.source === "llm" || (result.source === undefined && result.actionable_insight.trim() !== "");
  const styleLabel = quoteTypeOptions.find((option) => option.value === result.quote_type)?.label ?? result.quote_type;
  const usedLine = [
    result.seed_topic?.trim() ? `Topic: ${result.seed_topic.trim()}` : "",
    result.quote_type?.trim() ? `Style: ${styleLabel}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  if (result.quote.trim()) {
    const attribution: string[] = [];
    if (result.author_persona.trim()) attribution.push(`— **${result.author_persona}**`);
    if (isAi && result.current_date?.trim()) attribution.push(`*${result.current_date}*`);
    const attributionLine = attribution.length ? `\n\n${attribution.join("  \n")}` : "";
    sections.push(`## Your Quote\n\n> ${result.quote.replace(/\n+/g, "\n> ")}${attributionLine}`);
  }
  if (result.actionable_insight.trim()) {
    sections.push(`## Actionable Insight\n\n${result.actionable_insight}`);
  }

  const markdown = sections.join("\n\n---\n\n");

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <ResultActions getText={() => markdown} filename="motivational-quote" onRegenerate={onRegenerate} />
        <SaveToNotesButton baseTitle="Motivational quote" markdown={markdown} />
        {isAi ? (
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">
              AI-written for your mood. The name under it is an invented voice, not a real quotation.
            </p>
            {usedLine && <p className="text-xs text-muted-foreground">{usedLine}</p>}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Random quote from ZenQuotes. No AI was used.</p>
        )}
        <MarkdownContent content={markdown} />
      </CardContent>
    </Card>
  );
}
