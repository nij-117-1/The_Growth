// src/features/linguistic/language-tester/components/quiz/AssessmentQuiz.tsx
/**
 * Interactive multiple-choice quiz rendered from an AssessmentResponse.
 * Each question is a radio group (arrow keys move between options). The user answers every
 * question, then checks; the explanations are revealed, and the missed questions can be retried.
 * Answers are saved with the result, so a refresh keeps them.
 */
"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import type { AssessmentResult, McqQuestion } from "../../types";

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

interface AssessmentQuizProps {
  result: AssessmentResult;
  onProgress: (progress: NonNullable<AssessmentResult["progress"]>) => void;
}

export function AssessmentQuiz({ result, onProgress }: AssessmentQuizProps) {
  // Answers are keyed by question position so duplicate AI-written ids cannot clash.
  const [answers, setAnswers] = useState<Record<string, string>>(result.progress?.answers ?? {});
  const [checked, setChecked] = useState(result.progress?.checked ?? false);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const justChecked = useRef(false);

  const total = result.questions.length;
  const unanswered = result.questions.filter((_, index) => answers[index] === undefined).length;
  const score = result.questions.filter((question, index) => answers[index] === question.correct).length;

  // The Check button is replaced once answers are checked, so move focus to the score.
  useEffect(() => {
    if (checked && justChecked.current) summaryRef.current?.focus();
  }, [checked]);

  const save = (nextAnswers: Record<string, string>, nextChecked: boolean) => {
    setAnswers(nextAnswers);
    setChecked(nextChecked);
    onProgress({ answers: nextAnswers, checked: nextChecked });
  };

  const selectOption = (index: number, letter: string) => {
    if (!checked) save({ ...answers, [index]: letter }, false);
  };

  const handleCheck = () => {
    justChecked.current = true;
    save(answers, true);
  };

  /** Keeps the right answers and clears the rest. */
  const retryMissed = () => {
    const kept = result.questions.flatMap((question, index) =>
      answers[index] === question.correct ? [[String(index), question.correct]] : [],
    );
    save(Object.fromEntries(kept), false);
    summaryRef.current?.focus();
  };

  const handleReset = () => {
    save({}, false);
    summaryRef.current?.focus();
  };

  let summary: string;
  if (checked) summary = `Score: ${score} / ${total}`;
  else if (unanswered > 0) summary = `${unanswered} of ${total} left to answer.`;
  else summary = `All ${total} answered. Check when you are ready.`;

  return (
    <div className="space-y-4">
      {result.assessment_title && (
        <h2 dir="auto" className="text-lg font-semibold tracking-tight">
          {result.assessment_title}
        </h2>
      )}
      {result.level_rationale && (
        <details className="rounded-lg border border-border/70 px-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium sm:min-h-9">Why these fit your level</summary>
          <MarkdownContent content={result.level_rationale} listen={false} size="compact" dir="auto" className="pb-3 text-muted-foreground" />
        </details>
      )}

      {result.questions.map((question, index) => (
        <QuestionCard
          key={`${question.id}-${index}`}
          question={question}
          index={index}
          selected={answers[index]}
          checked={checked}
          onSelect={selectOption}
        />
      ))}

      {/* Sticky so the Check button and the score stay in view while a long quiz scrolls. */}
      <div className="sticky bottom-0 z-10 flex items-center justify-between gap-3 border-t border-border/60 bg-background/95 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <p
          ref={summaryRef}
          tabIndex={-1}
          role="status"
          className={cn(
            "text-sm text-muted-foreground focus-visible:outline-none",
            checked && "text-base font-semibold text-foreground"
          )}
        >
          {summary}
        </p>
        {checked ? (
          <div className="flex flex-wrap justify-end gap-2">
            {score < total && (
              <Button type="button" onClick={retryMissed} className="h-11 sm:h-9">
                Retry missed ({total - score})
              </Button>
            )}
            <Button type="button" variant="outline" onClick={handleReset} className="h-11 sm:h-9">
              Start over
            </Button>
          </div>
        ) : (
          <Button type="button" onClick={handleCheck} disabled={unanswered > 0} className="h-11 sm:h-9">
            Check answers
          </Button>
        )}
      </div>
    </div>
  );
}

interface QuestionCardProps {
  question: McqQuestion;
  index: number;
  selected: string | undefined;
  checked: boolean;
  onSelect: (index: number, letter: string) => void;
}

function QuestionCard({ question, index, selected, checked, onSelect }: QuestionCardProps) {
  const titleId = useId();
  const groupRef = useRef<HTMLDivElement>(null);
  const isCorrect = selected === question.correct;
  const answered = selected !== undefined;
  const letters = OPTION_KEYS.filter((letter) => Boolean(question.options[letter]));
  // Roving tab stop: the chosen option, or the first option when none is chosen.
  const tabStop = selected ?? letters[0];

  function moveWithArrows(event: KeyboardEvent<HTMLDivElement>) {
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    if (step === 0 || checked || letters.length === 0) return;
    event.preventDefault();
    const current = Math.max(0, letters.findIndex((letter) => letter === tabStop));
    const next = (current + step + letters.length) % letters.length;
    onSelect(index, letters[next]);
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle id={titleId} className="text-base leading-relaxed">
          <span className="mr-2 text-muted-foreground">{index + 1}.</span>
          <span dir="auto">{question.text}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div
          ref={groupRef}
          role="radiogroup"
          aria-labelledby={titleId}
          onKeyDown={moveWithArrows}
          className="grid gap-2 sm:grid-cols-2"
        >
          {letters.map((letter) => {
            const text = question.options[letter];
            const isThisSelected = selected === letter;
            const isThisCorrect = question.correct === letter;
            return (
              <button
                key={letter}
                type="button"
                role="radio"
                aria-checked={isThisSelected}
                tabIndex={letter === tabStop ? 0 : -1}
                onClick={() => onSelect(index, letter)}
                disabled={checked}
                className={cn(
                  "flex min-h-11 items-start gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors sm:min-h-0",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  !checked && isThisSelected && "border-primary bg-primary/10",
                  !checked && !isThisSelected && "hover:bg-muted/60",
                  checked && isThisCorrect && "border-success/50 bg-success/10",
                  checked && isThisSelected && !isThisCorrect && "border-destructive/50 bg-destructive/10",
                  checked && !isThisSelected && !isThisCorrect && "opacity-60"
                )}
              >
                <span className="mt-0.5 shrink-0 font-mono text-xs text-muted-foreground">{letter}</span>
                <span dir="auto" className="min-w-0 flex-1">{text}</span>
                {checked && isThisCorrect && (
                  <>
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    <span className="sr-only">Correct answer</span>
                  </>
                )}
                {checked && isThisSelected && !isThisCorrect && (
                  <>
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="sr-only">Your answer, incorrect</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
        {checked && answered && (
          <div
            className={cn(
              "rounded-lg p-3 text-sm",
              isCorrect
                ? "border border-success/30 bg-success/5"
                : "border border-destructive/30 bg-destructive/5"
            )}
          >
            <p className="font-medium">
              {isCorrect ? "Correct" : `Not quite — the answer is ${question.correct}.`}
            </p>
            {question.explanation && (
              <MarkdownContent
                content={question.explanation}
                listen={false}
                size="compact"
                dir="auto"
                className="mt-1 text-muted-foreground"
              />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
