// src/features/linguistic/word-of-the-day/components/results/WordOfTheDayResult.tsx
/**
 * The day's word: word, meaning and example up front, the deeper material collapsed,
 * then a box to practise it.
 */
"use client";

import { ChevronDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { WotdResponse } from "../../types";
import { exampleOf, wotdDetails, wotdToMarkdown } from "../../lib/format";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { PracticeBox } from "./PracticeBox";
import { SaveWordButton } from "@/features/linguistic/words/components/SaveWordButton";
import { ListenButton } from "@/features/voice/components/ListenButton";

export function WordOfTheDayResult({ result }: { result: WotdResponse }) {
  const language = result.target_language;
  const lang = speechLang(language);
  const translation = result.native_translation.trim();
  const reading = result.reading?.trim();
  const example = exampleOf(result);
  const meta = [language, result.date].filter(Boolean).join(" · ");

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <header className="space-y-1">
            {meta && <p className="text-xs text-muted-foreground">{meta}</p>}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 dir="auto" lang={lang} className="min-w-0 break-words text-4xl font-bold tracking-tight">
                {result.word}
              </h2>
              <ListenButton className="h-11 shrink-0 max-md:border-border md:h-8" text={result.word} label="the word" language={language} />
              {language && (
                <SaveWordButton
                  word={{
                    language,
                    text: result.word,
                    meaning: translation || result.primary_definition.slice(0, 1000),
                    reading,
                    example: example.sentence,
                    source: "word-of-the-day",
                  }}
                />
              )}
            </div>
            {reading && <p className="text-base text-muted-foreground">{reading}</p>}
            {translation && <p dir="auto" className="text-lg font-medium">{translation}</p>}
          </header>
          {result.primary_definition.trim() && (
            <MarkdownContent content={result.primary_definition} listen={false} layout="prose" />
          )}
          {result.phonetic_and_audio_guide.trim() && (
            <div className="space-y-1">
              <h3 className="text-sm font-semibold">How to say it</h3>
              <MarkdownContent content={result.phonetic_and_audio_guide} listen={false} layout="prose" size="compact" />
            </div>
          )}
          {example.sentence && (
            <figure className="space-y-1 rounded-lg border bg-muted/40 p-3">
              <blockquote dir="auto" lang={lang} className="break-words text-lg">
                {example.sentence}
              </blockquote>
              {example.translation && (
                <figcaption dir="auto" className="text-sm text-muted-foreground">
                  {example.translation}
                </figcaption>
              )}
              <ListenButton className="h-11 shrink-0 md:h-8" text={example.sentence} label="the example" language={language} />
            </figure>
          )}
          <div className="divide-y rounded-lg border">
            {wotdDetails(result).map((part) => (
              <details key={part.title} className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3 text-sm font-semibold outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                  {part.title}
                  <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
                </summary>
                <div dir="auto" className="px-3 pb-3">
                  <MarkdownContent content={part.body} listen={false} layout="prose" size="compact" />
                </div>
              </details>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            AI-generated. Check anything important in a dictionary.
          </p>
          <ResultActions
            filename={`word-of-the-day-${result.date ?? "today"}`}
            getText={() => wotdToMarkdown(result)}
          />
        </CardContent>
      </Card>
      <PracticeBox key={`${result.date}-${result.word}`} word={result.word} language={language} />
    </div>
  );
}
