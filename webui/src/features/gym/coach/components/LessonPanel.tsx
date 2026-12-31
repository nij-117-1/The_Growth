"use client";
/** A concept's lesson, with its example and common mistakes, and the two ways to practise it. */
import { Button } from "@/components/ui/button";
import type { Concept } from "../lib/concept";
import { Rungs } from "./LibraryPanel";

export function LessonPanel({ concept, level, onTrain, onTest }: { concept: Concept; level: number; onTrain: () => void; onTest: () => void }) {
  return (
    <article aria-labelledby="lesson-title" className="space-y-5 rounded-lg border border-border bg-card p-6">
      <header className="space-y-2">
        <h2 id="lesson-title" className="text-xl font-semibold">
          {concept.title}
        </h2>
        <p className="text-sm text-muted-foreground">{concept.summary}</p>
        <p className="flex items-center gap-2 text-sm">
          <Rungs level={level} /> <span>Your level: {level} of 3</span>
        </p>
      </header>

      <section aria-labelledby="lesson-idea" className="space-y-2">
        <h3 id="lesson-idea" className="font-medium">
          The idea
        </h3>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          {concept.lesson.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="lesson-example" className="space-y-2 rounded-md bg-muted/40 p-4">
        <h3 id="lesson-example" className="font-medium">
          Worked example
        </h3>
        <p className="text-sm">{concept.example.question}</p>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          {concept.example.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
        <p className="text-sm font-medium">Answer: {concept.example.answer}</p>
      </section>

      <section aria-labelledby="lesson-mistakes" className="space-y-2">
        <h3 id="lesson-mistakes" className="font-medium">
          Common mistakes
        </h3>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {concept.mistakes.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      </section>

      <div className="space-y-2 border-t border-border pt-4">
        <p className="text-sm text-muted-foreground">
          Train: hints are allowed, and the method is shown after a miss. Test: no hints; the method is shown at the end.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button className="min-h-11" onClick={onTrain}>
            Train this (5 questions)
          </Button>
          <Button variant="outline" className="min-h-11" onClick={onTest}>
            Test me (5 questions)
          </Button>
        </div>
      </div>
    </article>
  );
}
