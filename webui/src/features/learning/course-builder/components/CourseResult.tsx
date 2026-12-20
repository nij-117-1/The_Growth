// src/features/learning/explainer/components/results/CourseResult.tsx
/**
 * Renders the chapter-by-chapter Course Builder: the outline with progress,
 * the chapters written so far, and the box to ask for the next chapter.
 */
"use client";

import { AlertTriangle, ArrowRight, BookOpenText, CheckCircle2, Loader2, Lightbulb, ListOrdered } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Textarea } from "@/components/ui/textarea";
import { ResultCallout } from "@/features/learning/explainer/components/ResultCallout";
import type { TutorialChapter, TutorialState } from "@/features/learning/explainer/types";

interface CourseResultProps {
  state: TutorialState;
  busy: "plan" | "chapter" | null;
  error: string | null;
  nextRequest: string;
  onNextRequestChange: (value: string) => void;
  onNextChapter: () => void;
}

export function CourseResult({ state, busy, error, nextRequest, onNextRequestChange, onNextChapter }: CourseResultProps) {
  const written = state.chapters.length;
  const total = state.outline.length;
  const hasMore = written < total;
  const nextTitle = state.outline[written];
  const writingNext = busy === "chapter";

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListOrdered className="h-4 w-4 text-primary" />
            Outline
            <span className="ml-auto text-xs font-normal text-muted-foreground">
              {written} of {total} chapters
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ol className="space-y-1.5 text-sm">
            {state.outline.map((title, index) => {
              const done = index < written;
              const isNext = index === written;
              return (
                <li key={`${title}-${index}`} className="flex items-start gap-2">
                  {done ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <span className="flex size-4 shrink-0 items-center justify-center rounded-full border text-[10px] text-muted-foreground">
                      {index + 1}
                    </span>
                  )}
                  <span className={done ? "font-medium" : isNext ? "text-foreground" : "text-muted-foreground"}>
                    {index + 1}. {title}
                    {isNext && <span className="ml-2 text-xs text-primary">next</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          {state.prerequisites.length > 0 && (
            <div className="rounded-md bg-muted/50 p-3 text-sm">
              <p className="mb-1 font-medium">Before you start</p>
              <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
                {state.prerequisites.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {state.chapters.map((chapter, index) => (
        <ChapterCard key={`${chapter.title}-${index}`} chapter={chapter} number={index + 1} />
      ))}

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {hasMore ? (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div>
              <label htmlFor="next-chapter-request" className="text-sm font-medium">
                What do you expect in the next chapter? <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Textarea
                id="next-chapter-request"
                rows={2}
                maxLength={1000}
                value={nextRequest}
                onChange={(event) => onNextRequestChange(event.target.value)}
                disabled={writingNext}
                placeholder="e.g. Show a small code example and compare it with the previous chapter"
                className="mt-1.5"
              />
            </div>
            <Button onClick={onNextChapter} disabled={writingNext || busy !== null} className="w-full gap-2 sm:w-auto">
              {writingNext ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              {writingNext
                ? "Writing chapter…"
                : written === 0
                  ? `Write chapter 1: ${nextTitle}`
                  : `Write next chapter: ${nextTitle}`}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <p className="text-center text-sm text-muted-foreground">You have reached the last chapter of this outline.</p>
      )}
    </div>
  );
}

function ChapterCard({ chapter, number }: { chapter: TutorialChapter; number: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpenText className="h-4 w-4 shrink-0 text-primary" />
          <span>
            Chapter {number}: {chapter.title}
          </span>
        </CardTitle>
        {chapter.learner_request && (
          <p className="text-xs text-muted-foreground">You asked for: {chapter.learner_request}</p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <MarkdownContent content={chapter.technical_explanation} />
        {chapter.key_terms.length > 0 && (
          <div>
            <p className="mb-1.5 text-sm font-medium">Key terms</p>
            <ul className="flex flex-wrap gap-1.5">
              {chapter.key_terms.map((term) => (
                <li key={term} className="rounded-md border bg-muted/50 px-2 py-0.5 text-xs">
                  {term}
                </li>
              ))}
            </ul>
          </div>
        )}
        <ResultCallout icon={Lightbulb} title="Analogy" tone="info">
          <MarkdownContent content={chapter.mental_model_analogy} />
        </ResultCallout>
      </CardContent>
    </Card>
  );
}
