// src/features/practice/testing-portal/components/quiz/McqQuestionCard.tsx
/**
 * A single MCQ with instant right/wrong feedback on option click, the answer
 * explanation once revealed, an optional "How sure were you?" check, a
 * per-question retry, and a "Recheck with AI" button. If the AI recheck picks a different option from the answer key, the
 * card says so and shows both, rather than leaving the user to guess.
 */
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Loader2, MinusCircle, RefreshCcw, ShieldCheck, XCircle } from "lucide-react";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { unwrapAction } from "@/lib/action-result";
import { solveMcqAction } from "../../actions/solveMcq";
import { CONFIDENCE_OPTIONS, type Confidence } from "../../lib/quiz-progress";
import { SolverResult } from "../results/SolverResult";
import { InlineCode } from "./InlineCode";
import type { McqItem, McqSolverResponse, SolverFormValues } from "../../types";

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

interface McqQuestionCardProps {
  index: number;
  question: McqItem;
  selected?: string;
  onSelect: (option: string) => void;
  /** How sure the reader said they were, once answered. Optional: it can be skipped. */
  confidence?: Confidence;
  onConfidence: (level: Confidence) => void;
  /** Clears this question's answer so it can be tried again. */
  onClear: () => void;
  /** Back and Next, shown at the foot of the card in one-by-one mode. */
  navigation?: { isFirst: boolean; isLast: boolean; onPrevious: () => void; onNext: () => void };
  contextSetting?: string;
  /** Whether the right answer and the reason may be shown now. */
  reveal?: boolean;
  /** Whether an option may be picked now. */
  changeable?: boolean;
  /** Whether practice-only actions (try again, confidence, AI recheck) are offered. */
  practiceActions?: boolean;
}

export function McqQuestionCard({
  index,
  question,
  selected,
  onSelect,
  confidence,
  onConfidence,
  onClear,
  navigation,
  contextSetting,
  reveal = true,
  changeable = true,
  practiceActions = true,
}: McqQuestionCardProps) {
  const solver = useToolRequest<SolverFormValues, McqSolverResponse>({
    run: async (values: SolverFormValues) => unwrapAction(await solveMcqAction(values)),
  });

  // reveal: the result may be shown (practice after an answer, or any mode once the set is sent in).
  // changeable: the person may pick an option now (a test can change answers until it is sent in).
  // practiceActions: "Try again", the confidence check and the AI recheck exist only in practice, while it is open.
  // showAnswer: the right answer and reason may be shown, even for a question left unanswered (after a test).
  // judged: the person's own answer may be marked right or wrong.
  // Waits until the server has sent the right answer, so a reveal never shows an empty answer.
  const showAnswer = reveal && question.correct_answer !== "";
  const judged = showAnswer && selected !== undefined;
  const isCorrect = judged && selected === question.correct_answer;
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

  return (
    <Card className="max-lg:scroll-mt-[calc(var(--navbar-height,4rem)+0.5rem)]">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <MarkdownContent content={question.question_text} className="!prose-sm" />
            {/* Always mounted, so the result is announced when its text appears. Text is 700 in light mode for 4.5:1. */}
            <p
              role="status"
              className={cn(
                "flex items-center gap-1.5 text-sm font-medium",
                !showAnswer && "sr-only",
                judged ? (isCorrect ? "text-success" : "text-destructive") : "text-muted-foreground"
              )}
            >
              {showAnswer &&
                (!judged ? (
                  <>
                    <MinusCircle className="h-4 w-4" aria-hidden />
                    No answer. Correct answer: {question.correct_answer}
                  </>
                ) : isCorrect ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" aria-hidden />
                    Correct — {question.correct_answer}
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4" aria-hidden />
                    Wrong — correct answer: {question.correct_answer}
                  </>
                ))}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {OPTION_KEYS.map((key) => {
            const isSelected = selected === key;
            const isCorrectOption = showAnswer && key === question.correct_answer;
            const isWrongPick = judged && isSelected && key !== question.correct_answer;
            // Until the answer is shown (a test, while it is open), the chosen option is marked so the click is visible.
            const isChosen = isSelected && !showAnswer;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={isSelected}
                aria-disabled={!changeable || undefined}
                onClick={() => {
                  // Once answered (in practice, or once sent in), the options stay focusable but ignore clicks.
                  if (changeable) onSelect(key);
                }}
                className={cn(
                  "scroll-mb-40 flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-left text-base outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-sm",
                  "hover:border-primary/50",
                  showAnswer && "cursor-default",
                  isChosen && "border-primary bg-primary/10 ring-1 ring-primary/40",
                  isCorrectOption && "border-success/60 bg-success/10",
                  isWrongPick && "border-destructive/60 bg-destructive/10"
                )}
              >
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                    isChosen
                      ? "border-primary bg-primary text-primary-foreground"
                      : isCorrectOption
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

        {showAnswer && question.explanation && (
          <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Why</p>
            <MarkdownContent content={question.explanation} listen={false} className="text-sm leading-relaxed" />
          </div>
        )}

        {judged && practiceActions && (
          <div className="space-y-2 border-t border-border pt-3">
            <div role="group" aria-label="How sure were you?" className="flex flex-wrap items-center gap-2">
              <span className="w-full text-sm text-muted-foreground sm:w-auto">How sure were you?</span>
              {CONFIDENCE_OPTIONS.map((option) => (
                <Button
                  key={option.value}
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-pressed={confidence === option.value}
                  className={cn(
                    "h-11 flex-1 lg:h-7 sm:flex-none",
                    confidence === option.value && "border-primary bg-primary/10 text-primary"
                  )}
                  onClick={() => onConfidence(option.value)}
                >
                  {option.label}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="ghost" size="sm" className="h-11 gap-2 lg:h-7" onClick={onClear}>
                <RefreshCcw className="h-4 w-4" aria-hidden />
                Try again
              </Button>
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
            </div>
          {/* The wrapper stays mounted so the notice is announced when it appears. */}
          <div role="status">
            {disagrees && (
              <p className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                {/* No warning token in the theme, so amber stays here. */}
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
        {navigation && (
          <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
            <Button type="button" variant="outline" className="h-11 gap-2 lg:h-8" disabled={navigation.isFirst} onClick={navigation.onPrevious}>
              <ChevronLeft className="h-4 w-4" aria-hidden />
              Back
            </Button>
            <Button type="button" className="h-11 gap-2 lg:h-8" disabled={navigation.isLast} onClick={navigation.onNext}>
              Next
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
