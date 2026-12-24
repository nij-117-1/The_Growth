// src/features/practice/riddle/components/results/RiddleResult.tsx
/**
 * Displays the generated riddle, a running history of the user's attempts, hints, and
 * an answer box to keep guessing until the riddle is solved. Each attempt gets
 * feedback plus a thought-redirection nudge. The solution is only shown when the user
 * asks for it, and asking before solving is recorded as giving up.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { VoiceTextarea, ListenButton } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Eye,
  HelpCircle,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import type { RiddleAttempt, RiddleResponse } from "../../types";

interface RiddleResultProps {
  riddle: RiddleResponse;
  attempts: RiddleAttempt[];
  userAnswer: string;
  /** Hints received so far for this riddle. */
  hints: string[];
  isPending: boolean;
  error: string | null;
  isHintPending: boolean;
  hintError: string | null;
  /** True while the next riddle is being generated. */
  isGenerating: boolean;
  /** Whether the solution panel is open (kept on the round, so it survives a refresh). */
  solutionVisible: boolean;
  onAnswerChange: (answer: string) => void;
  onEvaluate: (answer: string) => void;
  onRequestHint: () => void;
  onToggleSolution: () => void;
  onNextRiddle: () => void;
}

export function RiddleResult({
  riddle,
  attempts,
  userAnswer,
  hints,
  isPending,
  error,
  isHintPending,
  hintError,
  isGenerating,
  solutionVisible,
  onAnswerChange,
  onEvaluate,
  onRequestHint,
  onToggleSolution,
  onNextRiddle,
}: RiddleResultProps) {
  const latest = attempts.length > 0 ? attempts[attempts.length - 1] : null;
  const solved = latest?.evaluation.is_correct ?? false;
  const chips = [riddle.riddle_type, riddle.target_domain, riddle.difficulty_level].filter(
    (value): value is string => Boolean(value),
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          {/* Always mounted so screen readers hear the verdict and each new hint, not just the page's "Result ready". */}
          <p role="status" className="sr-only">
            {latest ? (solved ? "Correct answer." : "Not quite. Try again or get a hint.") : ""}
          </p>
          <p role="status" className="sr-only">
            {hints.length > 0 ? `Hint ${hints.length} ready.` : ""}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="gap-1">
              <Sparkles className="h-3 w-3" aria-hidden />
              AI-generated
            </Badge>
            {chips.map((chip, index) => (
              <Badge key={`${chip}-${index}`} variant="outline" className="capitalize">
                {chip}
              </Badge>
            ))}
          </div>

          <div className="flex items-start gap-2">
            <Brain className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div className="min-w-0 max-w-[75ch]">
              <MarkdownContent content={riddle.riddle_text} />
            </div>
          </div>

          <Disclosure
            title={
              <span className="flex items-center gap-1.5">
                <Lightbulb className="h-4 w-4 text-primary" />
                Mental hook being trained
              </span>
            }
          >
            <MarkdownContent content={riddle.cognitive_trigger} listen={false} className="text-muted-foreground" />
          </Disclosure>

          {attempts.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold">Your attempts</p>
              <ol className="space-y-1.5">
                {attempts.map((attempt, index) => {
                  const attemptNumber = index + 1;
                  const correct = attempt.evaluation.is_correct;
                  return (
                    <li
                      key={index}
                      className={cn(
                        "flex items-start gap-2 rounded-lg border px-3 py-2 text-sm",
                        correct
                          ? "border-success/30 bg-success/10"
                          : "border-border bg-muted/40"
                      )}
                    >
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                        {attemptNumber}
                      </span>
                      {correct ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-destructive" />
                      )}
                      <span className="min-w-0 flex-1 break-words">{attempt.answer}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {correct ? "Correct" : "Not quite"}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {latest && (
            <div className="space-y-4 border-t border-border pt-4">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium",
                  latest.evaluation.is_correct
                    ? "border-success/30 bg-success/10 text-success"
                    : "border-destructive/30 bg-destructive/10 text-destructive"
                )}
              >
                {latest.evaluation.is_correct ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                {latest.evaluation.is_correct ? "Correct!" : "Not quite"}
              </span>
              <div className="space-y-1.5">
                <p className="text-sm font-semibold">Feedback</p>
                <MarkdownContent content={latest.evaluation.feedback} className="text-sm" />
              </div>
              <div className="space-y-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3">
                <p className="text-sm font-semibold">Shift your perspective</p>
                <MarkdownContent content={latest.evaluation.thought_redirection} listen={false} className="text-sm" />
                <ListenButton text={latest.evaluation.thought_redirection} label="nudge" />
              </div>
            </div>
          )}

          {solved ? (
            <div className="flex flex-col gap-3 rounded-lg border border-success/30 bg-success/10 p-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 text-sm font-medium text-success">
                <Trophy className="h-4 w-4 shrink-0" />
                Solved in {attempts.length} {attempts.length === 1 ? "attempt" : "attempts"}
                {hints.length > 0 && ` with ${hints.length} ${hints.length === 1 ? "hint" : "hints"}`} — nice work!
              </p>
              <Button
                type="button"
                size="lg"
                disabled={isGenerating}
                onClick={onNextRiddle}
                className="h-11 gap-2 sm:w-auto"
              >
                {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                {isGenerating ? "Crafting the next riddle…" : "Next riddle"}
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {hints.length > 0 && (
                <div className="space-y-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3">
                  <p className="flex items-center gap-1.5 text-sm font-semibold">
                    <HelpCircle className="h-4 w-4 text-primary" />
                    {hints.length === 1 ? "Hint" : `Hints (${hints.length})`}
                  </p>
                  <ol className="list-inside list-decimal space-y-1.5 text-sm">
                    {hints.map((text, index) => (
                      <li key={index}>
                        <MarkdownContent content={text} listen={false} className="text-sm" />
                        <span className="ml-2 inline-block align-middle">
                          <ListenButton text={text} label={`hint ${index + 1}`} />
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              <div className="space-y-1.5">
                <label htmlFor="riddle_answer" className="text-sm font-semibold">
                  Your answer
                </label>
                <VoiceTextarea
                  id="riddle_answer"
                  value={userAnswer}
                  onChange={(event) => onAnswerChange(event.target.value)}
                  placeholder={attempts.length > 0 ? "Try a different answer…" : "Type your answer…"}
                  disabled={isPending}
                  className="min-h-24 resize-none bg-transparent"
                />
              </div>
              {error && (
                <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
                  <AlertTriangle className="h-4 w-4" />
                  {error}
                </p>
              )}
              {hintError && (
                <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
                  <AlertTriangle className="h-4 w-4" />
                  {hintError}
                </p>
              )}
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={isHintPending || isPending}
                  onClick={onRequestHint}
                  className="h-11 gap-2 sm:w-auto"
                >
                  {isHintPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Finding a hint…
                    </>
                  ) : (
                    <>
                      <HelpCircle className="h-4 w-4" />
                      {hints.length > 0 ? "Get another hint" : "Get a hint"}
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  size="lg"
                  disabled={!userAnswer.trim() || isPending}
                  onClick={() => onEvaluate(userAnswer)}
                  className="h-11 w-full gap-2"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Checking answer…
                    </>
                  ) : (
                    <>
                      {attempts.length > 0 ? (
                        <RefreshCw className="h-4 w-4" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      {attempts.length > 0 ? "Check again" : "Submit answer"}
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-3 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11 gap-2 lg:h-7"
              aria-expanded={solutionVisible}
              onClick={onToggleSolution}
            >
              <Eye className="h-4 w-4" />
              {solutionVisible ? "Hide solution" : solved ? "Reveal solution" : "Give up and reveal"}
            </Button>
            {solutionVisible && (
              <div className="space-y-1.5 rounded-lg border border-success/20 bg-success/5 p-3">
                <p className="text-sm font-semibold">Solution</p>
                <MarkdownContent content={riddle.solution} className="text-sm" />
              </div>
            )}
          </div>

          {attempts.length > 0 && (
            <ResultActions
              filename="riddle-attempts"
              getText={() =>
                [
                  `# Riddle\n\n${riddle.riddle_text}`,
                  `## Attempts\n${attempts
                    .map((a, i) => `${i + 1}. ${a.answer} — ${a.evaluation.is_correct ? "correct" : "not quite"}`)
                    .join("\n")}`,
                  latest ? `## Latest feedback\n${latest.evaluation.feedback}` : "",
                  solved || solutionVisible ? `## Solution\n${riddle.solution}` : "",
                ]
                  .filter(Boolean)
                  .join("\n\n")
              }
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
