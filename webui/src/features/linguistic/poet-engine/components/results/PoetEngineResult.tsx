/**
 * One result, in learning order: the word and its plain meaning, the poem (read it first, then
 * reveal the translation), and the background behind a tap.
 */
"use client";

import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { ConceptOutcome } from "../../types";
import { plain } from "../../lib/text";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { SaveWordButton } from "@/features/linguistic/words/components/SaveWordButton";

function Disclosure({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group rounded-lg border border-border">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-4 py-2 text-sm font-semibold hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="min-w-0 px-4 pb-4 pt-1">{children}</div>
    </details>
  );
}

function Prose({ content }: { content: string }) {
  return <MarkdownContent content={content} layout="prose" size="base" listen={false} dir="auto" />;
}

interface PoetEngineResultProps {
  result: ConceptOutcome;
  /** Shown as the heading for results saved before the word was returned. */
  fallbackWord: string;
}

export function PoetEngineResult({ result, fallbackWord }: PoetEngineResultProps) {
  const word = plain(result.word) || fallbackWord;
  const poem = plain(result.original_poetry);
  const romanized = plain(result.poem_romanized);
  const translation = plain(result.soulful_translation);

  return (
    <Card className="min-w-0">
      <CardContent className="min-w-0 space-y-5 p-4 sm:p-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 dir="auto" className="min-w-0 break-words text-2xl font-bold tracking-tight">
              {word}
            </h2>
            {word && <ListenButton className="h-11 shrink-0 sm:h-8 sm:max-md:h-11" text={word} language={result.target_language} label="the word" />}
            {result.target_language && (
              <SaveWordButton
                className="shrink-0"
                word={{
                  language: result.target_language,
                  text: word.slice(0, 500),
                  meaning: plain(result.meaning).slice(0, 1000),
                  reading: plain(result.pronunciation).slice(0, 500),
                  source: "engine",
                }}
              />
            )}
          </div>
          {result.pronunciation && (
            <p className="text-sm italic text-muted-foreground">{plain(result.pronunciation)}</p>
          )}
          {result.meaning && (
            <p dir="auto" className="max-w-[65ch] break-words">{plain(result.meaning)}</p>
          )}
        </div>

        {poem && (
          <section aria-label="Poem" className="space-y-3 rounded-lg bg-muted/40 p-4 max-md:p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-muted-foreground">
                {result.poetic_style || "Poem"}
              </h3>
              <ListenButton className="h-11 shrink-0 sm:h-8 sm:max-md:h-11" text={poem} language={result.target_language} label="the poem" />
            </div>
            <p dir="auto" className="whitespace-pre-line break-words text-lg leading-9">{poem}</p>
            {romanized && (
              <p className="whitespace-pre-line break-words text-sm italic text-muted-foreground">{romanized}</p>
            )}
          </section>
        )}

        {translation && (
          // Keyed so a new poem starts with its translation hidden again.
          <Disclosure key={poem} title="Show translation (try reading the poem first)">
            <p dir="auto" className="whitespace-pre-line break-words leading-7">{translation}</p>
          </Disclosure>
        )}

        <div className="space-y-2">
          {result.etymological_soul && (
            <Disclosure title="Where the word comes from">
              <Prose content={result.etymological_soul} />
            </Disclosure>
          )}
          {result.visual_metaphor && (
            <Disclosure title="A picture to remember it by">
              <Prose content={result.visual_metaphor} />
            </Disclosure>
          )}
          {result.philosophical_reflection && (
            <Disclosure title="Reflection">
              <Prose content={result.philosophical_reflection} />
            </Disclosure>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          AI-generated. Check the origin in a dictionary or with a speaker before you rely on it.
        </p>
      </CardContent>
    </Card>
  );
}
