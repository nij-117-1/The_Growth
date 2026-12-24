// src/features/practice/puzzle/components/results/PuzzleResult.tsx
/**
 * The open puzzle: the text, feedback on the latest guess, hints on request, and the answer box.
 * The solution and the insight stay hidden until the puzzle is solved or the learner gives up.
 */
"use client";

import type { KeyboardEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VoiceTextarea } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { AlertTriangle, CheckCircle2, Eye, Lightbulb, Loader2, RefreshCw, Sparkles, Trophy, XCircle } from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import { useRevealOnPhone } from "../../../hooks/useRevealOnPhone";
import { difficultyLevels, type DifficultyLevel, type PuzzleAttempt, type PuzzleResponse } from "../../types";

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
  /** True once the solution was opened before solving. */
  gaveUp: boolean;
  /** Generates the next puzzle, optionally at another level. */
  onNextPuzzle: (level?: DifficultyLevel) => void;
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
  gaveUp,
  onNextPuzzle,
}: PuzzleResultProps) {
  const latest = attempts.length > 0 ? attempts[attempts.length - 1] : null;
  const solved = latest?.evaluation.is_correct ?? false;
  const accuracyPct = latest ? Math.round(latest.evaluation.accuracy_score * 100) : 0;
  const busy = isPending || isGenerating;
  const done = solved || gaveUp || revealedSolution !== undefined;
  const levelIndex = puzzle.difficulty_level ? difficultyLevels.indexOf(puzzle.difficulty_level) : -1;
  // Solved first time without hints: offer a harder one. Gave up: offer an easier one.
  const otherLevel =
    levelIndex < 0
      ? undefined
      : gaveUp
        ? difficultyLevels[levelIndex - 1]
        : solved && attempts.length === 1 && hints.length === 0
          ? difficultyLevels[levelIndex + 1]
          : undefined;
  const chips = [puzzle.puzzle_type, puzzle.target_domain, puzzle.difficulty_level].filter(
    (value): value is string => Boolean(value),
  );

  // Phones: each new verdict, hint or solution is brought into view.
  const verdictRef = useRevealOnPhone<HTMLDivElement>(attempts.length);
  const hintsRef = useRevealOnPhone<HTMLOListElement>(hints.length);
  const solutionRef = useRevealOnPhone<HTMLDivElement>(revealedSolution !== undefined ? 1 : 0);

  // Ctrl+Enter (Cmd+Enter on Mac) submits the answer, as in the other forms.
  const handleAnswerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      if (userAnswer.trim() && !busy) onEvaluate(userAnswer);
    }
  };

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        {/* Always mounted so screen readers hear the verdict and each new hint. */}
        <p role="status" className="sr-only">
          {latest ? (solved ? `Attempt ${attempts.length}: correct.` : `Attempt ${attempts.length}: not quite.`) : ""}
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

        <div className="max-w-[75ch] space-y-2">
          <p className="text-sm italic text-muted-foreground">{puzzle.puzzler_persona}</p>
          <MarkdownContent content={puzzle.puzzle_text} />
        </div>

        {latest && (
          <div ref={verdictRef} className="scroll-mt-20 space-y-2 border-t border-border pt-4">
            <p className={cn("flex items-start gap-1.5 text-sm font-semibold", solved ? "text-success" : "text-destructive")}>
              {solved ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              )}
              <span className="min-w-0 break-words">
                {solved ? "Correct!" : "Not quite"}: “{latest.answer}”
              </span>
            </p>
              {!solved && accuracyPct > 0 && <p className="text-xs text-muted-foreground">About {accuracyPct}% of the way there.</p>}
            <MarkdownContent content={latest.evaluation.evaluation_feedback} className="text-sm" />
            {!solved && (
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                <p className="text-sm font-semibold">Look at it another way</p>
                <MarkdownContent content={[latest.evaluation.hint_redirection, latest.evaluation.metacognitive_prompt].filter(Boolean).join("\n\n")} listen={false} className="text-sm" />
              </div>
            )}
          </div>
        )}

        {!done && hints.length > 0 && (
          <ol ref={hintsRef} className="scroll-mb-4 scroll-mt-20 space-y-2">
            {hints.map((text, index) => (
              <li key={index} className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <Lightbulb className="h-4 w-4 text-primary" aria-hidden />
                  Hint {index + 1}
                </p>
                <MarkdownContent content={text} className="text-sm" />
              </li>
            ))}
          </ol>
        )}

        {done ? (
          <div className="space-y-3">
            {solved && !gaveUp && (
              <p className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm font-medium text-success">
                <Trophy className="h-4 w-4 shrink-0" aria-hidden />
                Solved in {attempts.length} {attempts.length === 1 ? "attempt" : "attempts"}
                {hints.length > 0 && ` with ${hints.length} ${hints.length === 1 ? "hint" : "hints"}`}. Nice work!
              </p>
            )}
              {revealedSolution !== undefined ? (
                <div ref={solutionRef} className="scroll-mt-20 space-y-1.5 rounded-lg border border-success/20 bg-success/5 p-3">
                  <p className="text-sm font-semibold">Solution</p>
                  <MarkdownContent content={revealedSolution} />
                  <p className="text-xs text-muted-foreground">
                    <strong className="font-medium">The insight:</strong> {puzzle.cognitive_trigger}
                  </p>
                </div>
              ) : (
                <Button type="button" variant="ghost" className="h-11 gap-2 sm:h-11 lg:h-8" disabled={isRevealPending} onClick={onRevealSolution}>
                  <Eye className="h-4 w-4" aria-hidden />
                  {isRevealPending ? "Opening solution…" : "See the explanation"}
                </Button>
              )}
              {revealError && (
                <p role="alert" className="text-sm text-destructive">
                  {revealError}
                </p>
              )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" size="lg" disabled={isGenerating} onClick={() => onNextPuzzle()} className="h-11 gap-2 sm:h-11 sm:flex-1 lg:h-9">
                {isGenerating ? (
                  <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" aria-hidden />
                )}
                {isGenerating ? "Writing the next one…" : "Next puzzle"}
              </Button>
              {otherLevel && (
                <Button type="button" size="lg" variant="outline" disabled={isGenerating} onClick={() => onNextPuzzle(otherLevel)} className="h-11 sm:h-11 lg:h-9">
                  Try {gaveUp ? "an easier" : "a harder"} one ({otherLevel})
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="puzzle_answer" className="text-sm font-semibold">
                Your answer
              </label>
              <VoiceTextarea
                id="puzzle_answer"
                value={userAnswer}
                onChange={(event) => onAnswerChange(event.target.value)}
                onKeyDown={handleAnswerKeyDown}
                placeholder={attempts.length > 0 ? "Try a different answer…" : "Type your answer…"}
                disabled={isPending}
                className="min-h-20 resize-y bg-transparent md:max-lg:text-base"
              />
              <p className="hidden text-xs text-muted-foreground lg:block">Ctrl+Enter (Cmd+Enter on Mac) to check.</p>
            </div>
            {(error || hintError) && (
              <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
                {error || hintError}
              </p>
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button type="button" variant="outline" size="lg" disabled={isHintPending || busy} onClick={onRequestHint} className="h-11 gap-2 sm:h-11 lg:h-9">
                {isHintPending ? (
                  <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
                ) : (
                  <Lightbulb className="h-4 w-4" aria-hidden />
                )}
                {isHintPending ? "Finding a hint…" : hints.length > 0 ? "Another hint" : "Get a hint"}
              </Button>
              <Button type="button" size="lg" disabled={!userAnswer.trim() || busy} onClick={() => onEvaluate(userAnswer)} className="h-11 gap-2 sm:h-11 sm:flex-1 lg:h-9">
                {isPending ? (
                  <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden />
                )}
                {isPending ? "Checking answer…" : "Check answer"}
              </Button>
            </div>
              <Button type="button" variant="ghost" disabled={busy || isRevealPending} className="h-11 gap-2 text-muted-foreground sm:h-11 lg:h-8" onClick={onRevealSolution}>
                <Eye className="h-4 w-4" aria-hidden />
                {isRevealPending ? "Opening solution…" : "Give up and show the answer"}
              </Button>
              {revealError && (
                <p role="alert" className="text-sm text-destructive">
                  {revealError}
                </p>
              )}
          </div>
        )}

        {attempts.length > 1 && (
          <Disclosure title={`All your guesses (${attempts.length})`}>
            <ol className="list-inside list-decimal space-y-1">
              {attempts.map((attempt, index) => (
                <li key={index} className="break-words">
                  {attempt.answer}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {attempt.evaluation.is_correct ? "Correct" : "Not quite"}
                  </span>
                </li>
              ))}
            </ol>
          </Disclosure>
        )}

        {done && (
          <ResultActions
            filename="puzzle"
            getText={() =>
              [
                `# Puzzle\n\n${puzzle.puzzle_text}`,
                attempts.length > 0
                  ? `## Attempts\n${attempts
                      .map((a, i) => `${i + 1}. ${a.answer}: ${a.evaluation.is_correct ? "correct" : "not quite"}`)
                      .join("\n")}`
                  : "",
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
  );
}
