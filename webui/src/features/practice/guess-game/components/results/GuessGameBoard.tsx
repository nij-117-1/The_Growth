// src/features/practice/guess-game/components/results/GuessGameBoard.tsx
/**
 * The Guess Game board: a status line, then one card with the transcript, one text box that asks
 * a yes/no question or makes a guess, and the free helpers. Only guesses use up tries. The
 * outcome card shows when a game ends.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VoiceInput } from "@/features/voice";
import { Eye, HelpCircle, Loader2, LifeBuoy, RotateCcw, Sparkles, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChatTranscript } from "@/features/practice/components/chat/ChatTranscript";
import type { GuessGameSession } from "../../types";
import { gameSummary, isGameOver } from "../../lib/game-state";

export type TurnKind = "ask" | "guess" | "hint" | "coach";

/** How long the reveal button waits for a second tap before it disarms. */
const REVEAL_CONFIRM_MS = 4000;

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
  const [revealArmed, setRevealArmed] = useState(false);
  const revealTimer = useRef<number | undefined>(undefined);
  const outcomeRef = useRef<HTMLDivElement>(null);

  // Stop the reveal timer when the board unmounts.
  useEffect(() => () => window.clearTimeout(revealTimer.current), []);

  const over = isGameOver(session);
  const canSubmit = draft.trim().length > 0 && !isPending && !over;
  const outcome = session.solved ? "solved" : session.revealed ? "revealed" : over ? "out" : null;

  // The guess box unmounts when the game ends, so move focus to the outcome. Only on a change,
  // so a finished game that is restored on load does not take focus.
  const lastOutcome = useRef(outcome);
  useEffect(() => {
    if (outcome && outcome !== lastOutcome.current) outcomeRef.current?.focus();
    lastOutcome.current = outcome;
  }, [outcome]);

  const submit = (kind: "ask" | "guess") => {
    if (canSubmit) onPlay(kind, draft.trim());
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

  const left = Math.max(0, session.maxGuesses - session.guesses.length);
  const helperClass = "min-h-11 gap-2 sm:h-11 lg:h-8 lg:min-h-9";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-muted-foreground">
          <span className="font-medium capitalize text-foreground">{session.category}</span> ·{" "}
          <span className="capitalize">{session.difficulty}</span>
        </p>
        <p className="font-medium tabular-nums">
          {left} of {session.maxGuesses} guesses left
        </p>
      </div>
      <p className="text-xs text-muted-foreground">
        AI-generated: the clues and replies come from an AI model and can be wrong.
      </p>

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
              className="mt-3 min-h-11 gap-2 whitespace-normal sm:h-11 lg:h-8 lg:min-h-9"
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
            className="h-[min(45dvh,22rem)]"
          />
          {isPending && (
            <div className="flex flex-wrap items-center gap-2 border-t p-3 text-sm">
              <Loader2 className="h-4 w-4 shrink-0 motion-safe:animate-spin text-primary" aria-hidden />
              <p role="status" className="min-w-0 flex-1 font-medium">
                {pendingLabel ?? "Working…"}
              </p>
              <Button type="button" variant="outline" size="sm" className="min-h-11 lg:min-h-8" onClick={onStop}>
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
            <div className="space-y-3 border-t p-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                <VoiceInput
                  value={draft}
                  onChange={(event) => onDraftChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                    event.preventDefault();
                    submit(draft.trim().endsWith("?") ? "ask" : "guess");
                  }}
                  placeholder="Ask a question or guess…"
                  maxLength={200}
                  enterKeyHint="send"
                  disabled={isPending}
                  aria-label="Your question or guess"
                  aria-describedby="guess-help"
                  wrapperClassName="flex-1"
                  className="h-11 w-full bg-transparent md:max-lg:h-11 md:max-lg:text-base"
                />
                <div className="grid grid-cols-2 gap-2 sm:flex">
                  <Button
                    type="button"
                    variant="outline"
                    className={helperClass}
                    disabled={!canSubmit}
                    onClick={() => submit("ask")}
                  >
                    <HelpCircle className="h-4 w-4" aria-hidden />
                    Ask
                  </Button>
                  <Button type="button" className={helperClass} disabled={!canSubmit} onClick={() => submit("guess")}>
                    <Target className="h-4 w-4" aria-hidden />
                    Guess
                  </Button>
                </div>
              </div>
              <p id="guess-help" className="text-xs text-muted-foreground">
                Yes/no questions are free; only guesses use a try. Enter asks if the text ends with “?”, otherwise it
                guesses.
              </p>
              <div className="flex flex-wrap items-center gap-1 border-t pt-2">
                <Button type="button" variant="ghost" className={helperClass} disabled={isPending} onClick={() => onPlay("hint")}>
                  <Sparkles className="h-4 w-4" aria-hidden />
                  Hint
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
