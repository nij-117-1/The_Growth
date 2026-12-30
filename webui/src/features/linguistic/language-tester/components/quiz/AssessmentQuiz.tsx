// src/features/linguistic/language-tester/components/quiz/AssessmentQuiz.tsx
/**
 * Interactive multiple-choice quiz rendered from an AssessmentResponse.
 * Each question is a radio group (arrow keys move between options). The user answers every
 * question, then checks; the explanations are revealed, and the missed questions can be retried.
 * Answers are saved with the result, so a refresh keeps them.
 */
"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import type { AssessmentResult, CefrLevel, McqQuestion } from "../../types";
import { mcqMistakes } from "../../lib/mistakes";
import { remember } from "../../lib/remember";
import { nextStep, scoreOf } from "../../lib/scores";
import { useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { PHONE_SCROLL_MARGIN, QuizNav, showOnPhone, type QuestionState } from "./QuizNav";

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

interface AssessmentQuizProps {
  result: AssessmentResult;
  onProgress: (progress: NonNullable<AssessmentResult["progress"]>) => void;
  /** Called once when the answers are checked, with the score. */
  onChecked: (score: number, total: number) => void;
  /** Starts a new test one level up. Disabled while a run is in flight. */
  onNextLevel: (level: CefrLevel) => void;
  busy: boolean;
}

export function AssessmentQuiz({ result, onProgress, onChecked, onNextLevel, busy }: AssessmentQuizProps) {
  // Answers are keyed by question position so duplicate AI-written ids cannot clash.
  const [answers, setAnswers] = useState<Record<string, string>>(result.progress?.answers ?? {});
  const [checked, setChecked] = useState(result.progress?.checked ?? false);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const justChecked = useRef(false);
  const { targetLanguage } = useToolLanguagePair();
  const rootRef = useRef<HTMLDivElement>(null);
  // Phones show one question at a time until the answers are checked.
  const [current, setCurrent] = useState(() =>
    Math.max(0, result.questions.findIndex((_, index) => result.progress?.answers?.[index] === undefined)),
  );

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
    // Memory is filed under the current language, so skip a quiz written for another one.
    if (!result.pair || result.pair.target === targetLanguage) void remember(mcqMistakes(result.questions, answers));
    onChecked(scoreOf(result.questions, answers).score, total);
    showOnPhone(() => rootRef.current);
  };

  const goTo = (index: number) => {
    setCurrent(index);
    // Once checked every question is listed, so jump to the one asked for.
    showOnPhone(() => (checked ? rootRef.current?.querySelector(`[data-question="${index}"]`) : rootRef.current));
  };

  const goNext = () => {
    if (current < total - 1) goTo(current + 1);
    else goTo(result.questions.findIndex((_, index) => answers[index] === undefined));
  };

  const states: QuestionState[] = result.questions.map((question, index) => {
    if (answers[index] === undefined) return checked ? "wrong" : "open";
    if (!checked) return "answered";
    return answers[index] === question.correct ? "correct" : "wrong";
  });

  /** Keeps the right answers and clears the rest. */
  const retryMissed = () => {
    const kept = result.questions.flatMap((question, index) =>
      answers[index] === question.correct ? [[String(index), question.correct]] : [],
    );
    save(Object.fromEntries(kept), false);
    setCurrent(Math.max(0, result.questions.findIndex((question, index) => answers[index] !== question.correct)));
    summaryRef.current?.focus();
    showOnPhone(() => rootRef.current);
  };

  const handleReset = () => {
    save({}, false);
    setCurrent(0);
    summaryRef.current?.focus();
    showOnPhone(() => rootRef.current);
  };

  let summary: string;
  if (checked) summary = `Score: ${score} / ${total}`;
  else if (unanswered > 0) summary = `${unanswered} of ${total} left to answer.`;
  else summary = `All ${total} answered. Check when you are ready.`;

  const next = checked ? nextStep(score, total, result.level) : null;
  const missed = total - score;

  return (
    <div ref={rootRef} className={cn("space-y-4", PHONE_SCROLL_MARGIN)}>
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

      {next && (
        <section aria-label="Next step" className="space-y-2 rounded-lg border border-border bg-card p-3 text-sm sm:p-4">
          {next.kind === "up" ? (
            <>
              <p className="font-medium">
                You got {score} of {total}. {next.level} might be a good next step.
              </p>
              <p className="text-muted-foreground">This is a suggestion from one short test, not a grade.</p>
              <Button type="button" className="h-11 sm:h-9" onClick={() => onNextLevel(next.level)} disabled={busy}>
                Try {next.level} next
              </Button>
            </>
          ) : next.kind === "ready" ? (
            <p className="font-medium">You got {score} of {total}. Keep going at this level, or try a new situation.</p>
          ) : (
            <p className="font-medium">
              You got {score} of {total}. Read the explanations for the {missed} {missed === 1 ? "question" : "questions"} you missed, then retry them.
            </p>
          )}
        </section>
      )}

      <QuizNav states={states} current={checked ? null : current} onSelect={goTo} />

      {/* The minimum height keeps the phone's buttons low on the screen and stops them jumping. */}
      <div className={cn("space-y-4", !checked && "max-md:min-h-[45dvh]")}>
        {result.questions.map((question, index) => (
          <div
            key={`${question.id}-${index}`}
            data-question={index}
            className={cn(PHONE_SCROLL_MARGIN, !checked && index !== current && "max-md:hidden")}
          >
            <QuestionCard
              question={question}
              index={index}
              selected={answers[index]}
              checked={checked}
              onSelect={selectOption}
            />
          </div>
        ))}
      </div>

      {/* Sticky so the Check button and the score stay in view while a long quiz scrolls. */}
      <div className="sticky bottom-0 z-10 flex items-center justify-between gap-3 border-t border-border/60 bg-background/95 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur supports-[backdrop-filter]:bg-background/80 max-md:-mx-4 max-md:flex-col max-md:items-stretch max-md:gap-2 max-md:px-4 sm:max-md:-mx-6 sm:max-md:px-6 max-md:[@media(max-height:480px)]:flex-row max-md:[@media(max-height:480px)]:items-center">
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
          <div className="flex flex-wrap justify-end gap-2 max-md:*:flex-1">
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
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="size-11 shrink-0 md:hidden"
              onClick={() => goTo(current - 1)}
              disabled={current === 0}
              aria-label="Previous question"
            >
              <ChevronLeft aria-hidden />
            </Button>
            {unanswered > 0 && (
              <Button
                type="button"
                variant={answers[current] === undefined ? "outline" : "default"}
                className="h-11 flex-1 gap-1.5 md:hidden"
                onClick={goNext}
              >
                {current < total - 1 ? "Next question" : "Go to unanswered"}
                <ChevronRight aria-hidden />
              </Button>
            )}
            <Button
              type="button"
              onClick={handleCheck}
              disabled={unanswered > 0}
              className={cn("h-11 max-md:flex-1 sm:h-9", unanswered > 0 && "max-md:hidden")}
            >
              Check answers
            </Button>
            {unanswered === 0 && current < total - 1 && (
              <Button
                type="button"
                variant="outline"
                className="size-11 shrink-0 md:hidden"
                onClick={goNext}
                aria-label="Next question"
              >
                <ChevronRight aria-hidden />
              </Button>
            )}
          </div>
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
                  "flex min-h-11 items-start gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors max-md:min-h-12 max-md:py-3 max-md:text-base sm:max-md:min-h-12 md:min-h-0",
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
