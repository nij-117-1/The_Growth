// src/features/linguistic/language-tester/components/results/TranslationChallengeResult.tsx
/**
 * Renders a translation challenge with its instruction and source text, the
 * key vocabulary to watch, a cultural tip, and a revealable reference answer.
 */
"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { VoiceTextarea, ListenButton } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { ChallengeResponse } from "../../types";

/** Plain-language names for the test directions the seed picks (see actions/challenge.ts). */
const TEST_TYPE_LABELS: Record<string, string> = {
  translate_to_target: "Translate into the target language (active)",
  translate_to_native: "Translate into your native language (passive)",
  explain_meaning: "Explain the meaning and nuance",
};

function bulletList(items: string[]): string {
  return items.map((item) => `- ${item}`).join("\n");
}

/** Quotes every line, so a multi-line source text stays inside one blockquote. */
function quote(text: string): string {
  return text
    .split("\n")
    .map((line) => (line.trim() ? `> ${line}` : ">"))
    .join("\n");
}

export function TranslationChallengeResult({ result }: { result: ChallengeResponse }) {
  const [attempt, setAttempt] = useState("");
  const [revealed, setRevealed] = useState(false);

  const testTypeLabel = TEST_TYPE_LABELS[result.test_type] ?? result.test_type;

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-5">
          <MarkdownContent
            content={[
              testTypeLabel && `**Test type:** ${testTypeLabel}`,
              result.challenge_instruction && `## Your Task\n\n${result.challenge_instruction}`,
              result.source_text && `## Source Text\n\n${quote(result.source_text)}`,
              result.vocabulary_highlights.length
                ? `## Vocabulary to Watch\n\n${bulletList(result.vocabulary_highlights)}`
                : "",
              result.cultural_tip ? `## Cultural Tip\n\n${result.cultural_tip}` : "",
            ]
              .filter(Boolean)
              .join("\n\n---\n\n")}
          />
          <p className="mt-5 border-t pt-3 text-xs text-muted-foreground">
            AI-generated. Check the reference answer with a native speaker before you rely on it.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Your Attempt</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRevealed((current) => !current)}
              aria-expanded={revealed}
              className="gap-1.5 h-11 sm:h-8"
            >
              {revealed ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  Hide Reference
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Reveal Reference
                </>
              )}
            </Button>
          </div>
          <VoiceTextarea
            aria-label="Your attempt"
            className="min-h-32 resize-none bg-transparent"
            placeholder="Write your translation or explanation here…"
            value={attempt}
            onChange={(event) => setAttempt(event.target.value)}
          />
          {revealed && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Reference answer</p>
              <MarkdownContent
                content={result.correct_reference}
                listen={false}
                className="mt-1 text-sm"
              />
              <ListenButton label="reference answer" text={result.correct_reference} className="mt-1" />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
