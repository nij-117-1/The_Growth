// src/features/practice/testing-portal/components/quiz/McqQuestionCard.tsx
/**
 * One MCQ. Practice: a hint (fewer XP), then a pick. A wrong pick shows nothing more until the reader
 * chooses "Try again (fewer XP)" or "Show the answer". Test: a pick locks and nothing is shown until
 * the set is finished. After finishing, or in review, the answer and the explanation show.
 */
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { AlertTriangle, CheckCircle2, ChevronRight, Lightbulb, Loader2, RefreshCcw, ShieldCheck, XCircle } from "lucide-react";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { unwrapAction } from "@/lib/action-result";
import { solveMcqAction } from "../../actions/solveMcq";
import { CONFIDENCE_OPTIONS, type AnswerRecord, type Confidence } from "../../lib/quiz-progress";
import { SolverResult } from "../results/SolverResult";
import { InlineCode } from "./InlineCode";
import type { McqItem, McqSolverResponse, SolverFormValues } from "../../types";

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

interface McqQuestionCardProps {
  index: number;
  question: McqItem;
  answer: AnswerRecord | undefined;
  /** practice: hints, retries, the answer can be shown. test: one pick, no feedback until finished. */
  mode: "practice" | "test";
  /** The set is finished: answers and explanations show, nothing more can be picked. */
  finished: boolean;
  /** After finishing, practice questions can be tried again for learning. No XP. */
  reviewing: boolean;
  onSelect: (option: string) => void;
  onTryAgain: () => void;
  onShowAnswer: () => void;
  onHint: () => void;
  onConfidence: (level: Confidence) => void;
  onNext?: () => void;
  contextSetting?: string;
}

export function McqQuestionCard({
  index,
  question,
  answer,
  mode,
  finished,
  reviewing,
  onSelect,
  onTryAgain,
  onShowAnswer,
  onHint,
  onConfidence,
  onNext,
  contextSetting,
}: McqQuestionCardProps) {
  const solver = useToolRequest<SolverFormValues, McqSolverResponse>({
    run: async (values: SolverFormValues) => unwrapAction(await solveMcqAction(values)),
  });

  const selected = answer?.selected;
  const picked = selected !== undefined;
  const isRight = picked && selected === question.correct_answer;
  const practice = mode === "practice";
  // The key shows once it is finished, or in practice after a right pick or a reveal.
  const showKey = finished || reviewing || (practice && (isRight || Boolean(answer?.shown)));
  const canPick = !picked || reviewing;
  const wrongOpen = practice && picked && !isRight && !answer?.shown && !finished && !reviewing;
  const canHint = practice && !picked && !finished && !reviewing && !answer?.hintUsed;
  const canReveal = practice && !finished && !reviewing && !answer?.shown && !isRight;
  const disagrees = solver.data !== null && solver.data !== undefined && solver.data.correct_option !== question.correct_answer;

  const recheckWithAI = () => {
    solver.execute({
      question: question.question_text,
      context: contextSetting ?? "",
      option_count: 4,
      options: {
        A: question.options.A,
        B: question.options.B,
        C: question.options.C,
        D: question.options.D,
        E: "",
        F: "",
      },
      user_choice: "",
      has_image: false,
    });
  };

  const status = (() => {
    if (!showKey) {
      if (!picked) return null;
      if (practice && wrongOpen) return "Not quite. Try again, or show the answer.";
      return "Answer saved.";
    }
    if (!picked) return answer?.shown ? `Answer: ${question.correct_answer}` : null;
    return isRight ? `Correct — ${question.correct_answer}` : `Wrong — correct answer: ${question.correct_answer}`;
  })();

  return (
    <Card className="max-lg:scroll-mt-[calc(var(--navbar-height,4rem)+0.5rem)]">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <MarkdownContent content={question.question_text} className="!prose-sm" />
            {/* Always mounted, so the result is announced when its text appears. */}
            <p
              role="status"
              className={cn(
                "flex items-center gap-1.5 text-sm font-medium",
                status === null && "sr-only",
                showKey && isRight && "text-success",
                showKey && picked && !isRight && "text-destructive",
                !showKey && wrongOpen && "text-amber-700 dark:text-amber-300"
              )}
            >
              {showKey && picked && (isRight ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <XCircle className="h-4 w-4" aria-hidden />)}
              {status}
            </p>
          </div>
        </div>

        {canHint && (
          <div className="space-y-2">
            <Button type="button" variant="ghost" size="sm" className="h-11 gap-2 lg:h-7" onClick={onHint}>
              <Lightbulb className="h-4 w-4" aria-hidden />
              Hint (fewer XP)
            </Button>
          </div>
        )}
        {practice && answer?.hintUsed && !picked && (
          <p className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
            <span className="font-medium">Hint: </span>
            <InlineCode text={question.hint || "No hint for this question."} />
          </p>
        )}

        <div className="grid grid-cols-1 gap-2">
          {OPTION_KEYS.map((key) => {
            const isSelected = selected === key;
            const isCorrectOption = showKey && key === question.correct_answer;
            const isWrongPick = showKey && isSelected && key !== question.correct_answer;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={isSelected}
                aria-disabled={!canPick || undefined}
                onClick={() => {
                  if (canPick) onSelect(key);
                }}
                className={cn(
                  "scroll-mb-40 flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-left text-base outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-sm",
                  canPick ? "hover:border-primary/50" : "cursor-default",
                  isSelected && !showKey && "border-primary/60 bg-primary/5",
                  isCorrectOption && "border-success/60 bg-success/10",
                  isWrongPick && "border-destructive/60 bg-destructive/10"
                )}
              >
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                    isCorrectOption
                      ? "border-success/60 text-success"
                      : isWrongPick
                        ? "border-destructive/60 text-destructive"
                        : "text-muted-foreground"
                  )}
                >
                  {key}
                </span>
                <span className="min-w-0 flex-1 break-words">
                  <InlineCode text={question.options[key]} />
                </span>
                {isCorrectOption && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden />}
                {isWrongPick && <XCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden />}
              </button>
            );
          })}
        </div>

        {(wrongOpen || canReveal) && (
          <div className="flex flex-wrap items-center gap-2">
            {wrongOpen && (
              <Button type="button" variant="outline" size="sm" className="h-11 gap-2 lg:h-7" onClick={onTryAgain}>
                <RefreshCcw className="h-4 w-4" aria-hidden />
                Try again (fewer XP)
              </Button>
            )}
            {canReveal && (
              <Button type="button" variant="ghost" size="sm" className="h-11 lg:h-7" onClick={onShowAnswer}>
                Show the answer
              </Button>
            )}
          </div>
        )}

        {reviewing && picked && (
          <Button type="button" variant="ghost" size="sm" className="h-11 gap-2 lg:h-7" onClick={onTryAgain}>
            <RefreshCcw className="h-4 w-4" aria-hidden />
            Try again (review, no XP)
          </Button>
        )}

        {showKey && question.explanation && (
          <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Why</p>
            <MarkdownContent content={question.explanation} listen={false} className="text-sm leading-relaxed" />
          </div>
        )}

        {showKey && (picked || answer?.shown) && (
          <div className="space-y-2 border-t border-border pt-3">
            <div role="group" aria-label="How sure were you?" className="flex flex-wrap items-center gap-2">
              <span className="w-full text-sm text-muted-foreground sm:w-auto">How sure were you?</span>
              {CONFIDENCE_OPTIONS.map((option) => (
                <Button
                  key={option.value}
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-pressed={answer?.confidence === option.value}
                  className={cn(
                    "h-11 flex-1 lg:h-7 sm:flex-none",
                    answer?.confidence === option.value && "border-primary bg-primary/10 text-primary"
                  )}
                  onClick={() => onConfidence(option.value)}
                >
                  {option.label}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-11 gap-2 max-sm:h-auto max-sm:min-h-11 max-sm:whitespace-normal max-sm:text-left lg:h-7"
                disabled={solver.isPending}
                onClick={recheckWithAI}
                title="Sends this question, its options and the context to an AI model"
              >
                {solver.isPending ? (
                  <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
                ) : (
                  <ShieldCheck className="h-4 w-4" aria-hidden />
                )}
                {solver.isPending ? "Checking…" : "Doubt the answer? Ask AI again"}
              </Button>
              {onNext && (
                <Button type="button" size="sm" className="h-11 gap-2 sm:ml-auto lg:h-8" onClick={onNext}>
                  Next question
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </Button>
              )}
            </div>
            {/* The wrapper stays mounted so the notice is announced when it appears. */}
            <div role="status">
              {disagrees && (
                <p className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden />
                  <span>
                    The AI recheck picked <strong>{solver.data?.correct_option}</strong>, but the answer key says{" "}
                    <strong>{question.correct_answer}</strong>. Read both explanations before you decide which is right.
                  </span>
                </p>
              )}
            </div>
            {solver.error && (
              <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                {solver.error}
              </p>
            )}
            {solver.data && <SolverResult result={solver.data} options={question.options} />}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
