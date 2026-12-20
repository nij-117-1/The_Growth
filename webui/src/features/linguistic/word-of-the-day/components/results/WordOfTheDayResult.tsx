// src/features/linguistic/word-of-the-day/components/results/WordOfTheDayResult.tsx
/**
 * Renders the Word of the Day: the word and its translation as a header, then
 * each part (pronunciation, morphology, definition, history, usage, synonyms) as
 * its own card. Copy and download come from the shared ResultActions toolbar.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { WotdResponse } from "../../types";
import { wotdBody, wotdToMarkdown } from "../../lib/format";

export function WordOfTheDayResult({ result }: { result: WotdResponse }) {
  const translation = result.native_translation.trim();
  const meta = [
    result.target_language,
    result.date ? `Word of the day for ${result.date}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-4">
      <ResultActions
        filename={`word-of-the-day-${result.date ?? "today"}`}
        getText={() => wotdToMarkdown(result)}
      />
      <Card>
        <CardContent className="space-y-5 p-5">
          <header className="space-y-1">
            {meta && <p className="text-xs text-muted-foreground">{meta}</p>}
            <h2 className="break-words text-3xl font-bold tracking-tight">{result.word}</h2>
            {translation && <p className="text-base italic text-muted-foreground">{translation}</p>}
            <p className="text-xs text-muted-foreground">
              AI-generated. The same settings give the same word for the rest of the day.
            </p>
          </header>
          <MarkdownContent content={wotdBody(result)} layout="cards" />
        </CardContent>
      </Card>
    </div>
  );
}
