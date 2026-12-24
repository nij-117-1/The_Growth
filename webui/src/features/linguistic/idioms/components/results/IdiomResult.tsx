/**
 * The idiom lesson in reading order: the idiom (with read-aloud), what it means, a dialogue with
 * a hidden translation, and when to use it. Text is plain, so right-to-left languages get
 * dir="auto" and each read-aloud button speaks in the lesson's own language.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { parseDialogue, type DialogueLine } from "../../lib/format";
import type { IdiomLesson } from "../../types";

const SLOW_RATE = 0.6;
const HEADING = "text-sm font-semibold text-muted-foreground";

function Dialogue({ lines }: { lines: DialogueLine[] }) {
  return (
    <ul className="space-y-2">
      {lines.map((line, index) => (
        <li key={index} dir="auto" className="break-words leading-7">
          {line.speaker && <span className="font-semibold">{line.speaker}: </span>}
          {line.text}
        </li>
      ))}
    </ul>
  );
}

export function IdiomResult({ lesson, targetLanguage }: { lesson: IdiomLesson; targetLanguage: string }) {
  const lines = parseDialogue(lesson.dialogue_scenario);
  const translation = parseDialogue(lesson.dialogue_translation);
  const idiom = lesson.idiom_in_target_language;

  return (
    <Card>
      <CardContent className="space-y-6 p-4 sm:p-6">
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">{targetLanguage} idiom</p>
          <h2 dir="auto" className="break-words text-2xl font-bold tracking-tight sm:text-3xl">
            {idiom}
          </h2>
          {lesson.phonetic_pronunciation && (
            <p className="break-words text-sm text-muted-foreground">{lesson.phonetic_pronunciation}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <ListenButton text={idiom} language={targetLanguage} label="the idiom" caption="Hear it" className="h-11 shrink-0 max-md:flex-1 max-md:border-border md:h-8" />
            <ListenButton text={idiom} language={targetLanguage} rate={SLOW_RATE} label="the idiom slowly" caption="Slowly" className="h-11 shrink-0 max-md:flex-1 max-md:border-border md:h-8" />
          </div>
        </div>

        <div className="space-y-2 rounded-lg bg-muted/50 p-4">
          <p className="break-words text-lg leading-7">{lesson.figurative_meaning}</p>
          {lesson.literal_meaning && (
            <p className="break-words text-sm text-muted-foreground">Word for word: {lesson.literal_meaning}</p>
          )}
          {lesson.equivalent_in_native_language && (
            <p className="break-words text-sm">
              <span className="font-semibold">In {lesson.native_language || "your language"}: </span>
              {lesson.equivalent_in_native_language}
            </p>
          )}
        </div>

        {lines.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className={HEADING}>In a conversation</h3>
              <ListenButton text={lines.map((line) => line.text).join("\n")} language={targetLanguage} label="the dialogue" caption="Play dialogue" className="h-11 shrink-0 md:h-8" />
            </div>
            <Dialogue lines={lines} />
            {translation.length > 0 && (
              // Hidden first, so the learner tries to understand it before reading the translation.
              <details className="rounded-lg border border-border">
                <summary className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  Show translation
                </summary>
                <div className="px-3 pb-3 text-sm">
                  <Dialogue lines={translation} />
                </div>
              </details>
            )}
          </div>
        )}

        {lesson.cultural_context && (
          <div className="space-y-2">
            <h3 className={HEADING}>When to use it</h3>
            <p className="whitespace-pre-line break-words leading-7">
              {lesson.cultural_context.replace(/\*\*|__/g, "")}
            </p>
          </div>
        )}

        <p className="border-t pt-3 text-xs text-muted-foreground">
          AI-generated. Regional use and pronunciation can vary, so check with a native speaker before relying on it.
        </p>
      </CardContent>
    </Card>
  );
}
