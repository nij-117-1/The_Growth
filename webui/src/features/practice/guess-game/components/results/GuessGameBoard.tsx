// src/features/practice/guess-game/components/results/GuessGameBoard.tsx
/**
 * The Guess Game board: a progress line (tries, questions, hints), the facts gathered so far, the
 * transcript, and one composer with an explicit Ask (free) or Guess (uses a try) mode. The outcome
 * card shows when a game ends.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VoiceInput } from "@/features/voice";
import { Eye, HelpCircle, Loader2, LifeBuoy, RotateCcw, Sparkles, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChatTranscript } from "@/features/practice/components/chat/ChatTranscript";
import type { GameFact, GuessGameSession } from "../../types";
import { gameSummary, isGameOver } from "../../lib/game-state";
import { gameProgress, pickStarterQuestions, triesUsed } from "../../lib/progress";

export type TurnKind = "ask" | "guess" | "hint" | "coach";

/** How long the give-up button waits for a second tap before it disarms. */
const REVEAL_CONFIRM_MS = 4000;

const FACT_LABELS: Record<GameFact["answer"], string> = { yes: "Yes", no: "No", partly: "Partly" };

interface GuessGameBoardProps {
  session: GuessGameSession;
  isPending: boolean;
  /** The named step that is running, e.g. "Checking your guess…". */
  pendingLabel: string | null;
  /** Stops waiting for the request in flight. The reply is discarded and the typed text is kept. */
  onStop: () => void;
  error: string | null;
  draft: string;
  onDraftChange: (value: string) => void;
  onPlay: (kind: TurnKind, text?: string) => void;
  onReveal: () => void;
  onPlayAgain: () => void;
}

export function GuessGameBoard({
  session,
  isPending,
  pendingLabel,
  onStop,
  error,
  draft,
  onDraftChange,
  onPlay,
  onReveal,
  onPlayAgain,
}: GuessGameBoardProps) {
  const [mode, setMode] = useState<"ask" | "guess">("ask");
  const [revealArmed, setRevealArmed] = useState(false);
  const revealTimer = useRef<number | undefined>(undefined);
  const outcomeRef = useRef<HTMLDivElement>(null);

  // Stop the reveal timer when the board unmounts.
  useEffect(() => () => window.clearTimeout(revealTimer.current), []);

  const over = isGameOver(session);
  const canSubmit = draft.trim().length > 0 && !isPending && !over;
  const outcome = session.solved ? "solved" : session.revealed ? "revealed" : over ? "out" : null;

  // The composer unmounts when the game ends, so move focus to the outcome. Only on a change,
  // so a finished game that is restored on load does not take focus.
  const lastOutcome = useRef(outcome);
  useEffect(() => {
    if (outcome && outcome !== lastOutcome.current) outcomeRef.current?.focus();
    lastOutcome.current = outcome;
  }, [outcome]);

  const submit = () => {
    if (canSubmit) onPlay(mode, draft.trim());
  };

  const handleRevealTap = () => {
    if (!revealArmed) {
      setRevealArmed(true);
      window.clearTimeout(revealTimer.current);
      revealTimer.current = window.setTimeout(() => setRevealArmed(false), REVEAL_CONFIRM_MS);
      return;
    }
    window.clearTimeout(revealTimer.current);
    setRevealArmed(false);
    onReveal();
  };

  const progress = gameProgress(session);
  const used = triesUsed(progress);
  const facts = session.facts ?? [];
  // Starter questions are for the opening moves only; once a question is asked they get out of the way.
  const starters = progress.questions === 0 ? pickStarterQuestions([], 3) : [];
  const helperClass = "min-h-11 gap-2 sm:h-11 lg:h-9 lg:min-h-9";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
        <p className="text-muted-foreground">
          <span className="font-medium capitalize text-foreground">{session.category}</span> ·{" "}
          <span className="capitalize">{session.difficulty}</span>
        </p>
        <div className="flex items-center gap-3">
          <ul aria-hidden className="flex gap-1">
            {used.map((isUsed, index) => (
              <li
                key={index}
                className={cn("size-2.5 rounded-full border", isUsed ? "border-muted-foreground bg-muted-foreground" : "border-primary")}
              />
            ))}
          </ul>
          <p className="font-medium tabular-nums">
            {progress.left} of {progress.max} guesses left
          </p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        {progress.questions} {progress.questions === 1 ? "question" : "questions"} · {progress.hints}{" "}
        {progress.hints === 1 ? "hint" : "hints"}. AI-generated: the clues and replies come from an AI model and can be
        wrong.
      </p>

      {facts.length > 0 && (
        <details open className="rounded-lg border bg-card">
          <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Facts so far
            <span className="tabular-nums text-muted-foreground">{facts.length}</span>
          </summary>
          <ul className="space-y-1.5 border-t px-3 py-2 text-sm">
            {facts.map((fact, index) => (
              <li key={`${index}-${fact.question}`} className="flex items-start justify-between gap-3">
                <span className="min-w-0">{fact.question}</span>
                <span
                  className={cn(
                    "shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium",
                    fact.answer === "yes" && "border-success/40 text-success",
                    fact.answer === "no" && "border-border text-foreground",
                    fact.answer === "partly" && "border-border text-muted-foreground"
                  )}
                >
                  {FACT_LABELS[fact.answer]}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* Always mounted so the outcome is announced when it appears. */}
      <div role="status" className="empty:hidden">
        {outcome && (
          <div
            ref={outcomeRef}
            tabIndex={-1}
            className={cn(
              "rounded-lg border p-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
              outcome === "solved" ? "border-success/30 bg-success/10" : "border-border bg-muted/40"
            )}
          >
            <p className={cn("font-semibold", outcome === "solved" && "text-success")}>
              {outcome === "solved" && "Solved!"}
              {outcome === "revealed" && "Answer revealed"}
              {outcome === "out" && "Out of guesses"}
            </p>
            <p className="mt-1 text-muted-foreground">
              The answer was <span className="font-medium text-foreground">{session.mystery_item}</span>.{" "}
              {session.fun_fact}
            </p>
            <p className="mt-2 text-xs tabular-nums text-muted-foreground">{gameSummary(session)}</p>
            <Button
              type="button"
              className="mt-3 min-h-11 gap-2 whitespace-normal sm:h-11 lg:h-9 lg:min-h-9"
              onClick={onPlayAgain}
              disabled={isPending}
            >
              <RotateCcw className="h-4 w-4" />
              Play again
            </Button>
          </div>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          <ChatTranscript
            messages={session.log}
            isPending={isPending}
            emptyDescription="Your clues and guesses will appear here."
            className="h-auto min-h-0"
          />
          {isPending && (
            <div className="flex flex-wrap items-center gap-2 border-t p-3 text-sm">
              <Loader2 className="h-4 w-4 shrink-0 motion-safe:animate-spin text-primary" aria-hidden />
              <p role="status" className="min-w-0 flex-1 font-medium">
                {pendingLabel ?? "Working…"}
              </p>
              <Button type="button" variant="outline" size="sm" className="min-h-11 lg:min-h-9" onClick={onStop}>
                Stop waiting
              </Button>
            </div>
          )}
          {error && (
            <div className="border-t p-3">
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            </div>
          )}
          {!over && (
            <div className="sticky bottom-0 z-10 space-y-3 border-t bg-card p-3">
              {starters.length > 0 && !isPending && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Not sure where to start? Tap a question. Asking is free.</p>
                  <div className="flex flex-wrap gap-2">
                    {starters.map((question) => (
                      <Button
                        key={question}
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-11 whitespace-normal text-left lg:min-h-9"
                        onClick={() => onPlay("ask", question)}
                      >
                        {question}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              <div role="group" aria-label="What to send" className="inline-flex rounded-lg border p-0.5">
                <Button
                  type="button"
                  variant={mode === "ask" ? "secondary" : "ghost"}
                  size="sm"
                  aria-pressed={mode === "ask"}
                  className="min-h-11 lg:min-h-9"
                  onClick={() => setMode("ask")}
                >
                  Ask · free
                </Button>
                <Button
                  type="button"
                  variant={mode === "guess" ? "secondary" : "ghost"}
                  size="sm"
                  aria-pressed={mode === "guess"}
                  className="min-h-11 lg:min-h-9"
                  onClick={() => setMode("guess")}
                >
                  Guess · uses a try
                </Button>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                <VoiceInput
                  value={draft}
                  onChange={(event) => onDraftChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                    event.preventDefault();
                    submit();
                  }}
                  placeholder={mode === "ask" ? "Ask a yes/no question…" : "Type your guess…"}
                  maxLength={200}
                  enterKeyHint="send"
                  disabled={isPending}
                  aria-label={mode === "ask" ? "Your yes/no question" : "Your guess"}
                  aria-describedby="guess-help"
                  wrapperClassName="flex-1"
                  className="h-11 w-full bg-transparent md:max-lg:h-9 md:max-lg:text-base"
                />
                <Button
                  type="button"
                  className={cn(helperClass, "sm:min-w-24")}
                  variant={mode === "ask" ? "outline" : "default"}
                  disabled={!canSubmit}
                  onClick={submit}
                >
                  {mode === "ask" ? <HelpCircle className="h-4 w-4" aria-hidden /> : <Target className="h-4 w-4" aria-hidden />}
                  {mode === "ask" ? "Ask" : "Guess"}
                </Button>
              </div>
              <p id="guess-help" className="text-xs text-muted-foreground">
                {mode === "ask"
                  ? "Asking is free. Enter sends the question."
                  : "This uses one of your tries. Enter sends the guess."}
              </p>

              <div className="flex flex-wrap items-center gap-1 border-t pt-2">
                <Button type="button" variant="ghost" className={helperClass} disabled={isPending} onClick={() => onPlay("hint")}>
                  <Sparkles className="h-4 w-4" aria-hidden />
                  Hint (fewer XP)
                </Button>
                <Button type="button" variant="ghost" className={helperClass} disabled={isPending} onClick={() => onPlay("coach")}>
                  <LifeBuoy className="h-4 w-4" aria-hidden />
                  Coach me
                </Button>
                <Button
                  type="button"
                  variant={revealArmed ? "destructive" : "ghost"}
                  className={cn(helperClass, "whitespace-normal sm:ml-auto", !revealArmed && "text-muted-foreground")}
                  disabled={isPending}
                  onClick={handleRevealTap}
                >
                  <Eye className="h-4 w-4" aria-hidden />
                  {revealArmed ? "Tap again to end the game" : "Give up"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
