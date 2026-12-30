/**
 * The battle on screen. A "front line" header (both health bars and each round's score) sits over two
 * columns: the verdict and the challenge with the move box, and beside them the reference material.
 * On phones the columns stack. A finished battle shows the outcome and review instead.
 */
"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { Brain, Crosshair, FileText, Flag, History, Loader2, Plus, RotateCw, Swords, Target } from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { averageScorePercent } from "../../lib/archive";
import { asBullets, battleReport, briefingMarkdown, label } from "../../lib/report";
import { CALL_LABELS } from "../../lib/progress";
import type { BattleCall, BattlegroundSession } from "../../types";
import { TwoTapButton } from "../TwoTapButton";
import { BattleOutcome } from "./BattleOutcome";
import { RoundVerdict } from "./RoundVerdict";

interface BattlegroundBoardProps {
  session: BattlegroundSession;
  /** The thing to practise from the last reviewed battle, or an empty string. */
  drill: string;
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
  onCall: (call: BattleCall | undefined) => void;
  onCommit: (move: string) => void;
  /** Stops waiting for the verdict or the review. */
  onStop: () => void;
  onEnd: () => void;
  onNewBattle: () => void;
}

function HealthBar({ name, value, opponent }: { name: string; value: number; opponent: boolean }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="flex-1 space-y-1">
      <div className={`flex items-center justify-between gap-2 text-sm ${opponent ? "sm:flex-row-reverse" : ""}`}>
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
        className={`flex h-3 overflow-hidden rounded-full bg-muted ${opponent ? "" : "sm:justify-end"}`}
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
  drill,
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
  onCall,
  onCommit,
  onStop,
  onEnd,
  onNewBattle,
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
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1 max-sm:basis-full">
          <p className="text-xs text-muted-foreground">Battleground Simulator</p>
          <h1 className="text-xl font-semibold tracking-tight first-letter:uppercase sm:text-2xl">{context.domain}</h1>
          <p className="text-sm text-muted-foreground">
            {session.isActive ? `Round ${session.roundNumber}` : `${rounds.length} ${rounds.length === 1 ? "round" : "rounds"} played`} ·{" "}
            <span className="capitalize">{context.difficulty}</span>
            {averageScore === null ? "" : ` · average score ${averageScore}%`}
          </p>
        </div>
        <div className="flex gap-2">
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
          <Button type="button" variant="outline" className="h-11 gap-1.5 sm:h-11 lg:h-8" onClick={onNewBattle} disabled={starting}>
            <Plus className="h-4 w-4" aria-hidden />
            New battle
          </Button>
        </div>
      </header>

      <section aria-label="Front line" className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6">
          <HealthBar name="Your health" value={session.userHealth} opponent={false} />
          <HealthBar name="Opponent health" value={session.opponentHealth} opponent />
        </div>
        {rounds.length > 0 && (
          <ol aria-label="Score by round" className="flex flex-wrap items-end justify-center gap-2">
            {rounds.map((item) => (
              <li key={item.round} className="flex flex-col items-center gap-1 text-xs tabular-nums text-muted-foreground">
                <span aria-hidden className="flex h-10 w-7 items-end overflow-hidden rounded bg-muted">
                  <span className="w-full bg-primary" style={{ height: `${Math.round(item.score * 100)}%` }} />
                </span>
                <span>
                  <span className="sr-only">Round </span>R{item.round}
                  <span className="sr-only">:</span> {Math.round(item.score * 100)}%
                </span>
              </li>
            ))}
          </ol>
        )}
        {session.missionObjective && (
          <p className="text-sm">
            <span className="font-medium">Win by: </span>
            {session.missionObjective}
          </p>
        )}
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          {!session.isActive && (
            <BattleOutcome
              session={session}
              reviewPending={reviewPending}
              reviewError={reviewError}
              starting={starting}
              onReview={onReview}
              onStop={onStop}
              onPlayAgain={onPlayAgain}
            />
          )}

          <div ref={resultRef} className="scroll-mt-20 empty:hidden">
            {lastEvaluation && lastRound && (
              <RoundVerdict
                round={lastRound.round}
                move={session.lastMove}
                call={lastRound.call}
                evaluation={lastEvaluation}
              />
            )}
          </div>

          {session.isActive && !challenge && (
            <Card className="py-0">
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
                        <Card className="py-0">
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

                <fieldset disabled={isPending} className="border-t border-border pt-3">
                  <legend className="float-left mb-2 w-full text-sm font-medium">
                    Call your shot{" "}
                    <span className="font-normal text-muted-foreground">(optional, not sent to the AI)</span>
                  </legend>
                  <div className="clear-left grid grid-cols-3 gap-2 sm:max-w-sm">
                    {(Object.keys(CALL_LABELS) as BattleCall[]).map((call) => (
                      <label
                        key={call}
                        className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-border px-2 text-sm has-checked:border-primary has-checked:bg-primary/10 has-checked:font-medium has-focus-visible:ring-3 has-focus-visible:ring-ring/50 lg:min-h-9"
                      >
                        <input
                          type="radio"
                          name="battle_call"
                          className="sr-only"
                          checked={session.call === call}
                          onChange={() => onCall(call)}
                          onClick={() => session.call === call && onCall(undefined)}
                        />
                        {CALL_LABELS[call]}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="space-y-2">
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
                    className="min-h-24 resize-y bg-transparent max-lg:text-base"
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
                  {isPending && (
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span>Judging your move…</span>
                      <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 lg:h-8" onClick={onStop}>
                        Stop waiting
                      </Button>
                    </div>
                  )}
                  {error && (
                    <p role="alert" className="text-sm text-destructive">
                      {error} Your move is still in the box. Commit it again to retry.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="min-w-0 space-y-3">
          {session.isActive && drill && (
            <p className="flex gap-2 rounded-lg bg-primary/10 p-3 text-sm">
              <Target className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
              <span>
                <span className="font-medium">Your drill this battle: </span>
                {drill}
              </span>
            </p>
          )}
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
      </div>
    </div>
  );
}
