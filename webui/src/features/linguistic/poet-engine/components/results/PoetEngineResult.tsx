// src/features/linguistic/poet-engine/components/results/PoetEngineResult.tsx
/**
 * Renders the poetic concept explanation as cards in reading order: etymology,
 * original poetry, soulful translation, philosophical reflection, and a visual
 * metaphor.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ListenButton } from "@/features/voice";
import type { ConceptResponse } from "../../types";

/** One Markdown section, or "" when the body is empty. */
function section(title: string, body: string): string {
  const text = body.trim();
  return text ? `## ${title}\n\n${text}` : "";
}

/**
 * The poem is in the learner's target language (Urdu, Persian, Japanese, ...), so it
 * gets its own block with `dir="auto"`. The Markdown cards cannot set a text direction,
 * so a right-to-left verse inside them would sit left-aligned with its punctuation in
 * the wrong place. Line breaks are kept as written.
 */
function PoemBlock({ poem }: { poem: string }) {
  return (
    <Card>
      <CardContent className="min-w-0 space-y-4 p-4 sm:p-5">
        <h3 className="text-base font-semibold tracking-tight text-foreground">Original Poetry</h3>
        <div dir="auto" className="whitespace-pre-line break-words text-lg leading-8 text-foreground/90">
          {poem}
        </div>
      </CardContent>
    </Card>
  );
}

export function PoetEngineResult({ result }: { result: ConceptResponse }) {
  const poem = result.original_poetry.trim();
  const head = section("Etymological Soul", result.etymological_soul);
  const tail = [
    section("Soulful Translation", result.soulful_translation),
    section("Philosophical Reflection", result.philosophical_reflection),
    section("Visual Metaphor", result.visual_metaphor),
  ]
    .filter(Boolean)
    .join("\n\n");
  // What the Listen control reads, in reading order (the poem is plain text here).
  const spoken = [head, poem, tail].filter(Boolean).join("\n\n");

  return (
    <Card>
      <CardContent className="p-5">
        <p className="mb-3 text-sm text-muted-foreground sm:text-xs">
          AI-generated from the word and options you entered. Check the etymology in a dictionary or with a
          scholar before you rely on it.
        </p>
        <div className="space-y-4">
          {head && <MarkdownContent content={head} layout="cards" listen={false} />}
          {poem && <PoemBlock poem={poem} />}
          {tail && <MarkdownContent content={tail} layout="cards" listen={false} />}
          {spoken && (
            <div className="flex justify-end">
              <ListenButton text={spoken} label="response" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
