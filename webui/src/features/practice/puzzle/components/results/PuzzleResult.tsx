// src/features/practice/puzzle/components/results/PuzzleResult.tsx
/**
 * Displays the generated puzzle with its persona, a running history of the
 * user's attempts, hints on request, and an answer box to keep guessing until
 * the puzzle is solved. Each attempt is evaluated (accuracy, feedback, hint
 * redirection, metacognitive prompt). The solution is only shown when the
 * learner asks for it.
 */
"use client";

import { useState, type KeyboardEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VoiceTextarea, ListenButton } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import type { PuzzleAttempt, PuzzleResponse } from "../../types";

interface PuzzleResultProps {
  puzzle: PuzzleResponse;
  attempts: PuzzleAttempt[];
  userAnswer: string;
  /** Hints received so far for this puzzle. */
  hints: string[];
  /** The solution, once the learner has asked to see it. */
  revealedSolution?: string;
  isPending: boolean;
  error: string | null;
  isHintPending: boolean;
  hintError: string | null;
  isRevealPending: boolean;
  revealError: string | null;
  /** True while a new puzzle is being generated (from "Next puzzle"). */
  isGenerating: boolean;
  onAnswerChange: (answer: string) => void;
  onEvaluate: (answer: string) => void;
  onRequestHint: () => void;
  onRevealSolution: () => void;
  onNextPuzzle: () => void;
}

export function PuzzleResult({
  puzzle,
  attempts,
  userAnswer,
  hints,
  revealedSolution,
  isPending,
  error,
  isHintPending,
  hintError,
  isRevealPending,
  revealError,
  isGenerating,
  onAnswerChange,
  onEvaluate,
  onRequestHint,
  onRevealSolution,
  onNextPuzzle,
}: PuzzleResultProps) {
  const [solutionOpen, setSolutionOpen] = useState(false);
  const latest = attempts.length > 0 ? attempts[attempts.length - 1] : null;
  const solved = latest?.evaluation.is_correct ?? false;
  const accuracyPct = latest ? Math.round(latest.evaluation.accuracy_score * 100) : 0;
  const busy = isPending || isGenerating;

  const handleRevealClick = () => {
    if (revealedSolution === undefined) {
      onRevealSolution();
      setSolutionOpen(true);
      return;
    }
    setSolutionOpen((open) => !open);
  };

  // Ctrl+Enter (Cmd+Enter on Mac) submits the answer, as in the other forms.
  const handleAnswerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      if (userAnswer.trim() && !busy) onEvaluate(userAnswer);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex items-start gap-2">
            <Brain className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div className="min-w-0 max-w-[75ch]">
              <MarkdownContent content={puzzle.puzzle_text} />
            </div>
          </div>

          <Disclosure
            title={
              <span className="flex items-center gap-1.5">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                Puzzler &amp; cognitive trigger
              </span>
            }
          >
            <div className="flex items-start gap-2 italic text-muted-foreground">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <MarkdownContent content={puzzle.puzzler_persona} listen={false} className="min-w-0 flex-1 italic text-muted-foreground" />
            </div>
            <MarkdownContent content={puzzle.cognitive_trigger} listen={false} className="text-muted-foreground" />
          </Disclosure>

          <p className="text-xs text-muted-foreground">
            AI-generated puzzle. Your answers and the puzzle text are sent to your AI model to be checked and to give hints.
          </p>

          {attempts.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold">Your attempts</p>
              <ol className="space-y-1.5">
                {attempts.map((attempt, index) => {
                  const attemptNumber = index + 1;
                  const correct = attempt.evaluation.is_correct;
                  const pct = Math.round(attempt.evaluation.accuracy_score * 100);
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
                        {correct ? "Correct" : `${pct}%`}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* Always mounted, so the verdict is announced as a short line, not the whole feedback text. */}
          <p role="status" className="sr-only">
            {latest
              ? latest.evaluation.is_correct
                ? `Attempt ${attempts.length}: Correct!`
                : `Attempt ${attempts.length}: Not quite. Accuracy ${accuracyPct}%`
              : ""}
          </p>

          {latest && (
            <div className="space-y-4 border-t border-border pt-4">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium",
                    latest.evaluation.is_correct
                      ? "border-success/30 bg-success/10 text-emerald-700 dark:text-emerald-300"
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
                <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                  <Target className="h-4 w-4 text-primary" />
                  Accuracy: {accuracyPct}%
                </span>
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-semibold">Feedback</p>
                <MarkdownContent content={latest.evaluation.evaluation_feedback} className="text-sm" />
              </div>
              {latest.evaluation.hint_redirection && (
                <div className="space-y-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3">
                  <p className="text-sm font-semibold">Nudge toward the right path</p>
                  <MarkdownContent content={latest.evaluation.hint_redirection} listen={false} className="text-sm" />
                  <ListenButton text={latest.evaluation.hint_redirection} label="nudge" />
                </div>
              )}
              <div className="space-y-1.5 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                <p className="text-sm font-semibold">Rethink it</p>
                <MarkdownContent content={latest.evaluation.metacognitive_prompt} listen={false} className="text-sm" />
                <ListenButton text={latest.evaluation.metacognitive_prompt} label="prompt" />
              </div>
            </div>
          )}

          {(latest || solved) && (
            <div className="space-y-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 gap-2 lg:h-7"
                aria-expanded={solutionOpen}
                disabled={isRevealPending}
                onClick={handleRevealClick}
              >
                {isRevealPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : solutionOpen ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
                {isRevealPending ? "Opening solution…" : solutionOpen ? "Hide solution" : "Reveal solution"}
              </Button>
              {revealError && (
                <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
                  <AlertTriangle className="h-4 w-4" />
                  {revealError}
                </p>
              )}
              {solutionOpen && revealedSolution !== undefined && (
                <div className="space-y-1.5 rounded-lg border border-success/20 bg-success/5 p-3">
                  <p className="text-sm font-semibold">Solution &amp; breakdown</p>
                  <MarkdownContent content={revealedSolution} className="text-sm" />
                </div>
              )}
            </div>
          )}

          {solved ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                <Trophy className="h-4 w-4 shrink-0" />
                Solved in {attempts.length} {attempts.length === 1 ? "attempt" : "attempts"} — nice work!
              </div>
              <Button
                type="button"
                size="lg"
                disabled={isGenerating}
                onClick={onNextPuzzle}
                className="h-11 w-full gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Crafting the next puzzle…
                  </>
                ) : (
                  <>
                    Next puzzle
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {hints.length > 0 && (
                <div className="space-y-1.5 rounded-lg border border-sky-500/20 bg-sky-500/5 p-3">
                  <p className="flex items-center gap-1.5 text-sm font-semibold">
                    <HelpCircle className="h-4 w-4 text-sky-500" />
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
              <label htmlFor="puzzle_answer" className="text-sm font-medium">
                Your answer
              </label>
              <VoiceTextarea
                id="puzzle_answer"
                aria-label="Your answer"
                value={userAnswer}
                onChange={(event) => onAnswerChange(event.target.value)}
                onKeyDown={handleAnswerKeyDown}
                placeholder={
                  attempts.length > 0
                    ? "Try a different answer…"
                    : "Your answer… (for a logic grid, write one “item — value” per line)"
                }
                disabled={isPending}
                className="min-h-24 resize-none bg-transparent"
              />
              <p className="hidden text-xs text-muted-foreground lg:block">Press Ctrl+Enter (Cmd+Enter on Mac) to submit.</p>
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
                  disabled={isHintPending || busy}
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
                  disabled={!userAnswer.trim() || busy}
                  onClick={() => onEvaluate(userAnswer)}
                  className="h-11 w-full gap-2"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Evaluating…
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

          {attempts.length > 0 && (
            <ResultActions
              filename="puzzle-attempts"
              getText={() =>
                [
                  `# Puzzle\n\n${puzzle.puzzle_text}`,
                  `## Attempts\n${attempts
                    .map((a, i) => `${i + 1}. ${a.answer} — ${a.evaluation.is_correct ? "correct" : `${Math.round(a.evaluation.accuracy_score * 100)}%`}`)
                    .join("\n")}`,
                  hints.length > 0 ? `## Hints\n${hints.map((h, i) => `${i + 1}. ${h}`).join("\n")}` : "",
                  latest ? `## Latest feedback\n${latest.evaluation.evaluation_feedback}` : "",
                  revealedSolution !== undefined ? `## Solution\n${revealedSolution}` : "",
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
