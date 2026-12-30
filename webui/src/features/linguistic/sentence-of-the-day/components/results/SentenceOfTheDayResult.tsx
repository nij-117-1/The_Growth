// src/features/linguistic/sentence-of-the-day/components/results/SentenceOfTheDayResult.tsx
/**
 * The sentence as a small lesson: read and hear it, guess the meaning, reveal the explanation,
 * then practise it from memory. Give it a `key` per sentence so each one starts hidden.
 */
"use client";

import { useState, type ReactNode } from "react";
import { Brain, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { SentenceResponse } from "../../types";
import { sentenceToMarkdown } from "../../lib/format";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { SaveWordButton } from "@/features/linguistic/words/components/SaveWordButton";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { RecallPractice } from "./RecallPractice";

type Stage = "guess" | "study" | "recall";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2 border-t pt-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Note({ title, content }: { title: string; content: string }) {
  if (!content.trim()) return null;
  return (
    <Section title={title}>
      <div dir="auto" className="max-w-[65ch]">
        <MarkdownContent content={content} layout="prose" size="compact" listen={false} />
      </div>
    </Section>
  );
}

function optionLabel(value: string): string | null {
  if (!value || value === "random") return null;
  return value.charAt(0).toUpperCase() + value.slice(1).replace("-", " ");
}

interface SentenceOfTheDayResultProps {
  result: SentenceResponse;
  /** The learner's calendar date, empty until known. */
  today: string;
  practising: boolean;
  practiseError: string | null;
  /** Marks this sentence as said from memory. Undefined until today is known. */
  onPractise?: () => void;
}

export function SentenceOfTheDayResult({
  result,
  today,
  practising,
  practiseError,
  onPractise,
}: SentenceOfTheDayResultProps) {
  const [stage, setStage] = useState<Stage>("guess");
  const language = result.target_language.trim();
  const lang = speechLang(language);
  const meaning = result.natural_translation.trim() || result.literal_translation.trim();
  const practised = Boolean(result.practised_on);
  const meta = [
    "AI-generated",
    language,
    optionLabel(result.context_setting),
    optionLabel(result.complexity_level),
    result.date && (result.date === today ? "Today" : result.date),
    practised && "Practised",
  ].filter(Boolean);

  return (
    // Visible overflow on phones lets the action row stick to the bottom of the screen.
    <Card className="max-md:overflow-visible">
      <CardContent className="space-y-4 p-4 sm:p-6">
        <p className="text-xs font-medium text-muted-foreground">{meta.join(" · ")}</p>

        {stage === "recall" ? (
          <RecallPractice
            sentence={result.target_sentence}
            meaning={meaning}
            lang={lang}
            language={language}
            onClose={() => setStage("study")}
            practised={practised}
            onPractise={onPractise}
            practising={practising}
            practiseError={practiseError}
          />
        ) : (
          <>
            <div className="space-y-2">
              <h2 dir="auto" lang={lang} className="break-words text-2xl font-bold leading-snug sm:text-3xl">
                {result.target_sentence}
              </h2>
              {result.pronunciation.trim() && (
                <p dir="auto" className="break-words text-sm italic text-muted-foreground">
                  {result.pronunciation}
                </p>
              )}
              <ListenButton className="h-11 shrink-0 max-md:w-full max-md:border-border md:h-8" rate={0.9} text={result.target_sentence} language={language} label="sentence" />
              {result.target_language && (
                <SaveWordButton
                  word={{
                    language: result.target_language,
                    text: result.target_sentence,
                    meaning: result.natural_translation || result.literal_translation,
                    reading: result.pronunciation.slice(0, 500),
                    source: "sentence",
                  }}
                />
              )}
            </div>

            {stage === "guess" ? (
              <div className="space-y-2 border-t pt-4">
                <p className="text-sm text-muted-foreground">
                  Read it aloud and guess what it means. Then check.
                </p>
                <Button type="button" className="h-11 w-full gap-2 sm:w-auto md:h-9" onClick={() => setStage("study")}>
                  <Eye className="h-4 w-4" aria-hidden />
                  Show meaning
                </Button>
              </div>
            ) : (
              <>
                <div className="space-y-1 border-t pt-4">
                  <p dir="auto" className="break-words text-lg font-medium">{result.natural_translation}</p>
                  {result.literal_translation.trim() && (
                    <p dir="auto" className="break-words text-sm text-muted-foreground">
                      Word for word: {result.literal_translation}
                    </p>
                  )}
                </div>
                <Note title="Grammar" content={result.grammatical_highlight} />
                <Note title="Culture and when to say it" content={result.cultural_context} />
                {result.substitution_options.length > 0 && (
                  <Section title="Change one word">
                    <ul className="divide-y">
                      {result.substitution_options.map((variation, index) => (
                        <li key={index} className="flex items-center justify-between gap-3 py-2">
                          <div className="min-w-0">
                            <p dir="auto" lang={lang} className="break-words">{variation.sentence}</p>
                            {variation.meaning && (
                              <p dir="auto" className="break-words text-sm text-muted-foreground">
                                {variation.meaning}
                              </p>
                            )}
                          </div>
                          <ListenButton className="h-11 shrink-0 md:h-8" rate={0.9} text={variation.sentence} language={language} label={`variation ${index + 1}`} />
                        </li>
                      ))}
                    </ul>
                  </Section>
                )}
              </>
            )}
          </>
        )}

        {stage === "study" && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-4 max-md:bg-card/95 max-md:px-4 max-md:pt-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-md:backdrop-blur sm:max-md:-mx-6 sm:max-md:px-6">
            {meaning ? (
              <Button type="button" className="h-11 gap-2 max-md:flex-1 md:h-9" onClick={() => setStage("recall")}>
                <Brain className="h-4 w-4 max-[359px]:hidden" aria-hidden />
                Say it from memory
              </Button>
            ) : (
              <span />
            )}
            <ResultActions
              getText={() => sentenceToMarkdown(result)}
              filename={`sentence-of-the-day-${result.date || "saved"}`}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
