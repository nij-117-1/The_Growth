// src/features/linguistic/translator/components/results/TranslationResult.tsx
/**
 * Renders the Translator output. The translated text is the main block (large
 * text, first on the page). Cultural notes and the rationale follow as cards.
 * Copy and Download use the full Markdown from `translationMarkdown`. The text
 * is labelled as AI-generated.
 */
"use client";

import { useId } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { TranslationResponse } from "../../types";
import { translationNotesMarkdown } from "../../lib/format";

export function TranslationResult({ result }: { result: TranslationResponse }) {
  const headingId = useId();
  const translated = result.translated_text.trim();
  const notes = translationNotesMarkdown(result);

  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <section aria-labelledby={headingId} className="space-y-2">
          <h2 id={headingId} className="text-sm font-semibold text-muted-foreground">
            Translation
          </h2>
          {translated ? (
            <p className="whitespace-pre-line break-words text-lg leading-relaxed">{translated}</p>
          ) : (
            <p className="text-sm text-muted-foreground">No translation came back. Use Regenerate to try again.</p>
          )}
        </section>
        {notes && <MarkdownContent content={notes} layout="cards" />}
        <p className="border-t pt-3 text-sm text-muted-foreground sm:text-xs">
          AI-generated. Idioms, tone, and register can vary, so check the translation with a native speaker before
          relying on it for anything important.
        </p>
      </CardContent>
    </Card>
  );
}
