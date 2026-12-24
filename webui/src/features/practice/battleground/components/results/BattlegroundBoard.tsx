// src/features/practice/battleground/components/results/BattlegroundBoard.tsx
/**
 * The battle on screen, in one column: status, the verdict on the last move, the challenge with
 * the move box, then reference material. A finished battle shows the outcome and review instead.
 */
"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { Brain, Crosshair, FileText, Flag, History, Loader2, RotateCw, Swords } from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { averageScorePercent } from "../../lib/archive";
import { asBullets, battleReport, briefingMarkdown, label } from "../../lib/report";
import type { BattlegroundSession } from "../../types";
import { TwoTapButton } from "../TwoTapButton";
import { BattleOutcome } from "./BattleOutcome";
import { RoundVerdict } from "./RoundVerdict";

interface BattlegroundBoardProps {
  session: BattlegroundSession;
  isPending: boolean;
  error: string | null;
  /** True while the first challenge is being prepared. */
  openingBusy: boolean;
  /** The last failure to prepare the first challenge, shown with a retry. */
  openingError: string | null;
  reviewPending: boolean;
  reviewError: string | null;
  /** True while a new battle is being set up. */
  starting: boolean;
  onReview: () => void;
  onPlayAgain: () => void;
  onRetryOpening: () => void;
  onDraftChange: (draft: string) => void;
  onCommit: (move: string) => void;
  onEnd: () => void;
}

function HealthBar({ name, value, opponent }: { name: string; value: number; opponent: boolean }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="flex-1 space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">{name}</span>
        <span className="tabular-nums text-muted-foreground">{value} HP</span>
      </div>
      <div
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-valuetext={`${value} HP`}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={`h-full rounded-full transition-all motion-reduce:transition-none ${
            opponent ? "bg-destructive" : "bg-primary"
          }`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function BattlegroundBoard({
  session,
  isPending,
  error,
  openingBusy,
  openingError,
  reviewPending,
  reviewError,
  starting,
  onReview,
  onPlayAgain,
  onRetryOpening,
  onDraftChange,
  onCommit,
  onEnd,
}: BattlegroundBoardProps) {
  const { context, currentChallenge: challenge, rounds, lastEvaluation } = session;
  const averageScore = averageScorePercent(rounds);
  const canCommit = session.draft.trim().length > 0 && !isPending && session.isActive && challenge !== null;
  const lastRound = rounds[rounds.length - 1];

  const commit = () => {
    if (canCommit) onCommit(session.draft.trim());
  };

  // Ctrl+Enter (Cmd+Enter on Mac) commits. Enter alone is a new line, since moves are often long.
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      commit();
    }
  };

  // The verdict appears above the move box. Bring it into view after each round.
  const resultRef = useRef<HTMLDivElement>(null);
  const seenRounds = useRef(rounds.length);
  useEffect(() => {
    const before = seenRounds.current;
    seenRounds.current = rounds.length;
    if (rounds.length <= before || !resultRef.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultRef.current.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [rounds.length]);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1 space-y-1 max-sm:basis-44">
              <h2 className="text-base font-semibold first-letter:uppercase">{context.domain}</h2>
              <p className="text-xs text-muted-foreground">
                {session.isActive ? `Round ${session.roundNumber}` : `${rounds.length} ${rounds.length === 1 ? "round" : "rounds"} played`} ·{" "}
                <span className="capitalize">{context.difficulty}</span>
                {averageScore === null ? "" : ` · average score ${averageScore}%`}
              </p>
            </div>
            {session.isActive && (
              <TwoTapButton
                label="End battle"
                armedLabel="Tap again to end this battle"
                variant="ghost"
                onConfirm={onEnd}
                disabled={isPending}
                icon={<Flag className="h-4 w-4" />}
              />
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <HealthBar name="Your health" value={session.userHealth} opponent={false} />
            <HealthBar name="Opponent health" value={session.opponentHealth} opponent />
          </div>
          {session.missionObjective && (
            <p className="text-sm">
              <span className="font-medium">Win by: </span>
              {session.missionObjective}
            </p>
          )}
        </CardContent>
      </Card>

      {!session.isActive && (
        <BattleOutcome
          session={session}
          reviewPending={reviewPending}
          reviewError={reviewError}
          starting={starting}
          onReview={onReview}
          onPlayAgain={onPlayAgain}
        />
      )}

      <div ref={resultRef} className="scroll-mt-20">
        {lastEvaluation && lastRound && (
          <RoundVerdict round={lastRound.round} move={session.lastMove} evaluation={lastEvaluation} />
        )}
      </div>

      <Disclosure
        defaultOpen={session.isActive && rounds.length === 0}
        title={
          <span className="flex items-center gap-1.5">
            <FileText className="h-4 w-4 text-primary" />
            Mission briefing
          </span>
        }
      >
        <MarkdownContent content={briefingMarkdown(session)} listen={false} layout="prose" size="compact" />
      </Disclosure>

      {session.isActive && !challenge && (
        <Card>
          <CardContent className="space-y-3 p-4 sm:p-5">
            {openingBusy ? (
              <p role="status" className="flex items-center gap-2 text-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                Preparing the first challenge. Your setup is saved.
              </p>
            ) : (
              <>
                <p role={openingError ? "alert" : "status"} className="text-sm">
                  {openingError ?? "The first challenge has not been prepared yet. Your setup is saved."}
                </p>
                <Button type="button" onClick={onRetryOpening} className="h-11 sm:h-11 gap-1.5 lg:h-8">
                  <RotateCw className="h-4 w-4" />
                  Prepare the first challenge
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {challenge && session.isActive && (
        // Phones: the card must not clip, so the move box can stick to the bottom while reading.
        <Card className="max-sm:overflow-visible">
          <CardContent className="space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Crosshair className="h-4 w-4 text-primary" />
              <p className="text-sm font-semibold">Round {session.roundNumber} challenge</p>
              <Badge variant="secondary" className="ml-auto capitalize">
                Opponent: {label(challenge.tactic_type)}
              </Badge>
            </div>
            <MarkdownContent content={challenge.briefing} listen={false} className="text-sm text-muted-foreground" />
            <MarkdownContent content={challenge.challenge} listen={false} className="rounded-lg bg-primary/5 p-3 text-sm font-medium" />
            <MarkdownContent content={challenge.question} listen={false} className="text-sm italic" />
            {challenge.constraints.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {challenge.constraints.map((constraint) => (
                  <Badge key={constraint} variant="outline" className="h-auto whitespace-normal text-left">
                    {constraint}
                  </Badge>
                ))}
              </div>
            )}
            {challenge.intel.trim() && (
              <Disclosure defaultOpen title="Intelligence to analyse">
                <MarkdownContent content={asBullets(challenge.intel)} listen={false} className="text-sm text-muted-foreground" />
              </Disclosure>
            )}

            <div className="space-y-2 border-t border-border pt-3 max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:-mx-4 max-sm:bg-card max-sm:px-4 max-sm:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              <Label htmlFor="battle_move" className="text-sm font-medium">
                Your move
              </Label>
              <VoiceTextarea
                id="battle_move"
                value={session.draft}
                onChange={(event) => onDraftChange(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="e.g. Isolate the file servers first, then feed the attacker a decoy…"
                disabled={isPending}
                maxLength={4000}
                rows={4}
                className="min-h-24 resize-y bg-transparent max-lg:text-base max-sm:max-h-32 max-sm:min-h-16"
              />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className={`text-xs text-muted-foreground ${session.draft.length > 3500 ? "" : "max-sm:hidden"}`}>
                  {session.draft.length > 3500
                    ? `${4000 - session.draft.length} characters left.`
                    : "Say what you do and why. Ctrl or ⌘ + Enter commits."}
                </p>
                <div className="flex items-center gap-2 max-sm:*:w-full">
                  <Button
                    type="button"
                    onClick={commit}
                    disabled={!canCommit}
                    className="h-11 sm:h-11 gap-1.5 lg:h-8"
                  >
                    {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Swords className="h-4 w-4" />}
                    {isPending ? "Adjudicating…" : "Commit this move"}
                  </Button>
                </div>
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error} Your move is still in the box. Commit it again to retry.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {session.opponentLearningLog.trim() && (
        <Disclosure
          title={
            <span className="flex items-center gap-1.5">
              <Brain className="h-4 w-4 text-primary" />
              What the opponent knows about you
            </span>
          }
        >
          <MarkdownContent content={session.opponentLearningLog} listen={false} className="text-sm" />
          {session.opponentStrategy.trim() && (
            <p>
              <span className="font-medium">Its plan: </span>
              {session.opponentStrategy}
            </p>
          )}
        </Disclosure>
      )}

      {rounds.length > 0 && (
        <Disclosure
          title={
            <span className="flex items-center gap-1.5">
              <History className="h-4 w-4 text-primary" />
              Round history ({rounds.length})
            </span>
          }
        >
          <ol className="space-y-2 text-sm">
            {[...rounds].reverse().map((item) => (
              <li key={item.round} className="rounded-lg bg-muted/50 p-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium">
                    Round {item.round} · <span className="capitalize">{label(item.tactic)}</span>
                  </span>
                  <span className="tabular-nums text-muted-foreground">{Math.round(item.score * 100)}%</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-muted-foreground">{item.move}</p>
              </li>
            ))}
          </ol>
          <ResultActions filename="battleground-report" getText={() => battleReport(session)} />
        </Disclosure>
      )}
    </div>
  );
}
