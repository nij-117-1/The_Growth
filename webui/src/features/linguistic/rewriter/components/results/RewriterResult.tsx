// src/features/linguistic/rewriter/components/results/RewriterResult.tsx
/**
 * Rewrite output. The polished text is shown as plain text so the user's own characters
 * (#, *, >) are never read as Markdown and line breaks are kept. The original is one tap
 * away for comparison, the rationale and improvements are Markdown cards, and the AI
 * disclosure says what was sent to the model.
 */
"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { RewriteOutcome } from "../../types";

function bulletList(items: string[]): string {
  return items.map((item) => `- ${item}`).join("\n");
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

interface RewriterResultProps {
  result: RewriteOutcome;
  /** Puts the rewritten text into the Original Text field so it can be rewritten again. */
  onUseAsInput?: (text: string) => void;
}

export function RewriterResult({ result, onUseAsInput }: RewriterResultProps) {
  const [sentFor, setSentFor] = useState<string | null>(null);
  const rewritten = result.rewritten_text.trim();
  const original = result.source_text?.trim() ?? "";
  const movedToInput = rewritten !== "" && sentFor === rewritten;

  const sections: string[] = [];
  if (result.rationale.trim()) {
    sections.push(`## Rationale\n\n${result.rationale.trim()}`);
  }
  sections.push(
    result.improvements_made.length
      ? `## Improvements Made\n\n${bulletList(result.improvements_made)}`
      : "## Improvements Made\n\n_No improvements listed._"
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-5">
          <section aria-label="Rewritten text" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Rewritten text</h2>
              <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
                AI-generated
              </span>
            </div>
            <p className="whitespace-pre-wrap break-words text-base leading-relaxed">
              {rewritten || "The model returned no text. Try Regenerate."}
            </p>
            {original && rewritten && (
              <p className="text-sm text-muted-foreground sm:text-xs">
                {wordCount(original)} words before, {wordCount(rewritten)} after
              </p>
            )}
            {onUseAsInput && rewritten && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 gap-1.5 sm:h-8"
                  onClick={() => {
                    onUseAsInput(rewritten);
                    setSentFor(rewritten);
                  }}
                >
                  <Pencil className="h-4 w-4" aria-hidden />
                  Rewrite this text again
                </Button>
                {movedToInput && (
                  <span role="status" className="text-xs text-muted-foreground">
                    Moved to Original Text. Edit it, then press Rewrite.
                  </span>
                )}
              </div>
            )}
          </section>

          {original && (
            <details className="rounded-lg border border-border/70 px-3">
              <summary className="flex min-h-11 cursor-pointer items-center rounded-md text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8">
                Compare with original text
              </summary>
              <p className="whitespace-pre-wrap break-words pb-3 text-sm text-muted-foreground">{original}</p>
            </details>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <MarkdownContent content={sections.join("\n\n---\n\n")} layout="cards" />
          <p className="mt-5 border-t pt-3 text-xs text-muted-foreground">
            AI-generated. Check that the meaning, facts, and names still match the original before you
            use it. Sent to the AI model: the original text, your tone, audience, goal, and custom
            instructions, plus your active master subject if one is set.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
