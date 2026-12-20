// src/features/linguistic/sentence-of-the-day/components/results/SentenceOfTheDayResult.tsx
/**
 * Renders the Sentence of the Day output as a composed Markdown document: the
 * featured sentence with its translations, grammar, cultural context, and
 * substitution options. Labelled as AI-generated, with copy and download.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { SentenceResponse } from "../../types";

function bulletList(items: string[]): string {
  return items.map((item) => `- ${item}`).join("\n");
}

/** Builds the document once so the rendered view and the copied text stay in step. */
function buildMarkdown(result: SentenceResponse): string {
  // Headings start at ## because the page title is the only h1.
  const header: string[] = [`## ${result.target_sentence}`];
  if (result.natural_translation.trim()) {
    header.push(`*${result.natural_translation.trim()}*`);
  }

  const sections: string[] = [header.join("\n\n")];
  if (result.literal_translation.trim()) {
    sections.push(`**Literal translation:** ${result.literal_translation.trim()}`);
  }
  if (result.grammatical_highlight.trim()) {
    sections.push(`### Grammatical Highlight\n\n${result.grammatical_highlight.trim()}`);
  }
  if (result.cultural_context.trim()) {
    sections.push(`### Cultural Context\n\n${result.cultural_context.trim()}`);
  }
  sections.push(
    result.substitution_options.length
      ? `### Try These Variations\n\n${bulletList(result.substitution_options)}`
      : "### Try These Variations\n\n_No variations returned._"
  );
  return sections.join("\n\n---\n\n");
}

/** Plain-text export: the sentence, translations, and notes, without the page chrome. */
function toPlainMarkdown(result: SentenceResponse): string {
  const lines = [`# ${result.target_sentence}`];
  if (result.natural_translation.trim()) lines.push(result.natural_translation.trim());
  if (result.literal_translation.trim()) lines.push(`Literal translation: ${result.literal_translation.trim()}`);
  if (result.grammatical_highlight.trim()) lines.push(`## Grammatical Highlight\n${result.grammatical_highlight.trim()}`);
  if (result.cultural_context.trim()) lines.push(`## Cultural Context\n${result.cultural_context.trim()}`);
  if (result.substitution_options.length) lines.push(`## Variations\n${bulletList(result.substitution_options)}`);
  return lines.join("\n\n");
}

export function SentenceOfTheDayResult({ result }: { result: SentenceResponse }) {
  // A result restored from an older browser draft has no target_language, so default it here.
  const language = (result.target_language ?? "").trim();
  const meta = [
    "AI-generated",
    language || null,
    result.date ? `Featured on ${result.date}` : null,
  ].filter(Boolean);

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        {/* The AI label sits above the output, so it is read before the content. */}
        <p className="text-xs font-medium text-muted-foreground">{meta.join(" · ")}</p>
        <MarkdownContent content={buildMarkdown(result)} />
        <ResultActions
          getText={() => toPlainMarkdown(result)}
          filename={`sentence-of-the-day-${result.date || "today"}`}
        />
      </CardContent>
    </Card>
  );
}
