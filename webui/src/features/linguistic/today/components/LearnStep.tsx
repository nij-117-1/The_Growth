/** Step 2: a few phrases for the next place. */
"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { PhraseRow } from "../../assistant/components/PhraseRow";
import { SayItBack } from "./SayItBack";
import { todayLessonAction } from "../actions/today";
import type { Lesson } from "../lib/schemas";

interface LearnStepProps {
  placeId: string;
  language: string;
  lesson: Lesson | null;
  onLesson: (lesson: Lesson) => void;
  onNext: () => void;
}

export function LearnStep({ placeId, language, lesson, onLesson, onNext }: LearnStepProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function load() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await todayLessonAction(placeId);
        if (result.ok) onLesson(result.data);
        else setError(result.error);
      } catch {
        setError("Could not reach the server. Try again.");
      }
    });
  }

  if (!lesson) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          The AI model gets your language pair, level, goal and recent mistakes to choose the phrases.
        </p>
        <Button type="button" className="h-11 md:h-9" disabled={isPending} onClick={load}>
          {isPending ? "Preparing your phrases…" : "Show me the phrases"}
        </Button>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p dir="auto">{lesson.intro}</p>
      <p className="text-xs text-muted-foreground">AI-generated. Listen to each one and say it aloud.</p>
      <ul className="space-y-2">
        {lesson.phrases.map((item, index) => (
          <PhraseRow key={index} item={item} language={language} />
        ))}
      </ul>
      <SayItBack />
      <Button type="button" className="h-11 md:h-9" onClick={onNext}>
        Use them in a short scene
      </Button>
    </div>
  );
}
