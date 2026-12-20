// src/features/practice/guess-game/components/results/GuessGameBoard.tsx
/**
 * The Guess Game board. The chat card holds the transcript and the guess box. Hints, coaching,
 * and reveal are separate actions in their own card: hints and coaching add a reply and do not
 * use up a guess. The outcome card shows when a game ends.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VoiceInput } from "@/features/voice";
import { Eye, Loader2, LifeBuoy, RotateCcw, Send, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChatTranscript } from "@/features/practice/components/chat/ChatTranscript";
import type { GuessGameSession } from "../../types";
import { isGameOver } from "../../lib/game-state";

/** How long the reveal button waits for a second tap before it disarms. */
const REVEAL_CONFIRM_MS = 4000;

interface GuessGameBoardProps {
  session: GuessGameSession;
  isPending: boolean;
  /** The named step that is running, e.g. "Checking your guess…". */
  pendingLabel: string | null;
  /** Stops waiting for the request in flight. The reply is discarded and the typed guess is kept. */
  onStop: () => void;
  error: string | null;
  guessDraft: string;
  onGuessDraftChange: (value: string) => void;
  onGuess: (guess: string) => void;
  onHint: () => void;
  onCoach: () => void;
  onReveal: () => void;
  onPlayAgain: () => void;
}

export function GuessGameBoard({
  session,
  isPending,
  pendingLabel,
  onStop,
  error,
  guessDraft,
  onGuessDraftChange,
  onGuess,
  onHint,
  onCoach,
  onReveal,
  onPlayAgain,
}: GuessGameBoardProps) {
  const [revealArmed, setRevealArmed] = useState(false);
  const revealTimer = useRef<number | undefined>(undefined);
  const outcomeRef = useRef<HTMLDivElement>(null);

  // Stop the reveal timer when the board unmounts.
  useEffect(() => () => window.clearTimeout(revealTimer.current), []);

  const over = isGameOver(session);
  const canSubmit = guessDraft.trim().length > 0 && !isPending && !over;
  const outcome = session.solved ? "solved" : session.revealed ? "revealed" : over ? "out" : null;

  // The guess box unmounts when the game ends, so move focus to the outcome. Only on a change,
  // so a finished game that is restored on load does not take focus.
  const lastOutcome = useRef(outcome);
  useEffect(() => {
    if (outcome && outcome !== lastOutcome.current) outcomeRef.current?.focus();
    lastOutcome.current = outcome;
  }, [outcome]);

  const submitGuess = () => {
    if (!canSubmit) return;
    onGuess(guessDraft.trim());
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm">
          <span className="rounded-full border border-border px-2.5 py-0.5 font-medium capitalize">
            {session.category}
          </span>
          <span className="rounded-full border border-border px-2.5 py-0.5 font-medium capitalize">
            {session.difficulty}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium tabular-nums">
          <span>
            Guesses left: {Math.max(0, session.maxGuesses - session.guesses.length)} of {session.maxGuesses}
          </span>
          <span className="text-muted-foreground">Hints: {session.hints.length}</span>
        </div>
      </div>

      {/* Always mounted so the outcome is announced when it appears. */}
      <div role="status">
        {outcome && (
          <div
            ref={outcomeRef}
            tabIndex={-1}
            className={cn(
              "rounded-lg border p-4 text-sm outline-none",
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
            <Button
              type="button"
              className="mt-3 min-h-11 gap-2 whitespace-normal sm:h-9"
              onClick={onPlayAgain}
              disabled={isPending}
            >
              <RotateCcw className="h-4 w-4" />
              Play again with the same settings
            </Button>
          </div>
        )}
      </div>

      {/* Chat card: the transcript and the guess box only. */}
      <Card>
        <CardContent className="p-0">
          <ChatTranscript
            messages={session.log}
            isPending={isPending}
            emptyDescription="Your hints and guesses will appear here."
            className="h-[min(45dvh,22rem)]"
          />
          {isPending && (
            <div className="flex flex-wrap items-center gap-2 border-t p-3 text-sm">
              <Loader2 className="h-4 w-4 shrink-0 motion-safe:animate-spin text-primary" aria-hidden />
              <p role="status" className="min-w-0 flex-1 font-medium">
                {pendingLabel ?? "Working…"}
              </p>
              <Button type="button" variant="outline" size="sm" className="min-h-11 sm:min-h-8" onClick={onStop}>
                Stop waiting
              </Button>
            </div>
          )}
          {!over && (
            <div className="space-y-2 border-t p-3">
              <div className="flex items-end gap-2">
                <VoiceInput
                  value={guessDraft}
                  onChange={(event) => onGuessDraftChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && canSubmit) {
                      event.preventDefault();
                      submitGuess();
                    }
                  }}
                  placeholder="Type your guess…"
                  disabled={isPending}
                  aria-label="Your guess"
                  aria-describedby="guess-help"
                  wrapperClassName="flex-1"
                  className="h-11 w-full bg-transparent sm:h-8"
                />
                <Button
                  type="button"
                  size="icon"
                  className="size-11 sm:size-8"
                  disabled={!canSubmit}
                  onClick={submitGuess}
                  aria-label="Send guess"
                  title="Send your guess"
                >
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
              <p id="guess-help" className="text-xs text-muted-foreground">
                Enter sends your guess. Each guess uses one of your tries.
              </p>
            </div>
          )}
          {error && (
            <div className="border-t p-3">
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Help card: separate from the chat. Hints and coaching do not use up a guess. */}
      {!over && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div>
              <h3 className="text-sm font-semibold">Stuck?</h3>
              <p className="text-xs text-muted-foreground">
                Hints and coaching add a reply to the chat. They do not use up a guess.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button type="button" variant="outline" className="min-h-11 justify-start gap-2 sm:h-9" disabled={isPending} onClick={onHint}>
                <Sparkles className="h-4 w-4" />
                Get a hint
              </Button>
              <Button type="button" variant="outline" className="min-h-11 justify-start gap-2 sm:h-9" disabled={isPending} onClick={onCoach}>
                <LifeBuoy className="h-4 w-4" />
                Get coaching
              </Button>
            </div>
            <div className="border-t pt-3">
              <Button
                type="button"
                variant={revealArmed ? "destructive" : "ghost"}
                className="min-h-11 w-full justify-start gap-2 whitespace-normal text-left sm:h-9 sm:w-auto"
                disabled={isPending}
                onClick={handleRevealTap}
              >
                <Eye className="h-4 w-4" />
                {revealArmed ? "Tap again to end the game and reveal the answer" : "Give up and reveal the answer"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
