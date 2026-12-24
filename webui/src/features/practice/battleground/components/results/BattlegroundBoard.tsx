// src/features/practice/battleground/components/results/BattlegroundBoard.tsx
/**
 * The battle on screen. Desktop: the current challenge and the move box on the left; the mission,
 * the opponent's notes, the last adjudication and the round history on the right. Phone: one column
 * in the same order.
 */
"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { VoiceTextarea, ListenButton } from "@/features/voice";
import { Brain, Crosshair, FileText, Flag, History, Info, Loader2, RotateCw, Swords } from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { averageScorePercent } from "../../lib/archive";
import type { BattlegroundSession } from "../../types";
import { TwoTapButton } from "../TwoTapButton";

interface BattlegroundBoardProps {
  session: BattlegroundSession;
  isPending: boolean;
  error: string | null;
  /** True while the first challenge is being prepared. */
  openingBusy: boolean;
  /** The last failure to prepare the first challenge, shown with a retry. */
  openingError: string | null;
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

function label(text: string): string {
  return text.replace(/_/g, " ");
}

/** The whole battle as Markdown, for copying or saving. */
function battleReport(session: BattlegroundSession): string {
  const { context, rounds } = session;
  const average = averageScorePercent(rounds);
  const header = [
    "# Battleground report",
    `**Domain:** ${context.domain} (${context.difficulty})`,
    `**Your style:** ${session.combatStyle}`,
    `**Expertise:** ${session.expertise}`,
    `**Mission:** ${session.missionObjective}`,
    `**Average score:** ${average === null ? "—" : `${average}%`}`,
    `**Result:** ${session.terminationReason || "In progress"}`,
  ];
  const roundBlocks = rounds.map(
    (item) =>
      `### Round ${item.round}: ${label(item.tactic)} (${Math.round(item.score * 100)}%)\n\n**Your move:** ${item.move}` +
      (item.feedback ? `\n\n**Feedback:** ${item.feedback}` : ""),
  );
  return [...header, "## Rounds", ...roundBlocks].join("\n\n");
}

export function BattlegroundBoard({
  session,
  isPending,
  error,
  openingBusy,
  openingError,
  onRetryOpening,
  onDraftChange,
  onCommit,
  onEnd,
}: BattlegroundBoardProps) {
  const { context, currentChallenge: challenge, rounds, lastEvaluation } = session;
  const averageScore = averageScorePercent(rounds);
  const averageText = averageScore === null ? "—" : `${averageScore}%`;
  const canCommit = session.draft.trim().length > 0 && !isPending && session.isActive && challenge !== null;
  const hasOpponentNotes = Boolean(
    session.opponentLearningLog.trim() || session.opponentStrategy.trim() || session.opponentFirstImpression.trim(),
  );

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

  // On narrow screens the adjudication sits below the challenge. Bring it into view after each round.
  const resultRef = useRef<HTMLDivElement>(null);
  const seenRounds = useRef(rounds.length);
  useEffect(() => {
    const before = seenRounds.current;
    seenRounds.current = rounds.length;
    if (rounds.length <= before || !resultRef.current) return;
    if (window.matchMedia("(min-width: 1280px)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultRef.current.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [rounds.length]);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 space-y-1.5">
              <p className="text-sm font-semibold capitalize">{context.domain}</p>
              <div className="flex flex-wrap gap-1.5 text-xs capitalize">
                <Badge>Round {session.roundNumber}</Badge>
                <Badge variant="secondary">{context.difficulty}</Badge>
                <Badge variant="outline">You: {session.combatStyle}</Badge>
                <Badge variant="outline">{session.expertise}</Badge>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium tabular-nums">Average score: {averageText}</span>
              {session.isActive && (
                <TwoTapButton
                  label="End battle"
                  armedLabel="Tap again to end this battle"
                  onConfirm={onEnd}
                  disabled={isPending}
                  icon={<Flag className="h-4 w-4" />}
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <HealthBar name="Your health" value={session.userHealth} opponent={false} />
            <HealthBar name="Opponent health" value={session.opponentHealth} opponent />
          </div>

          <p className="text-xs text-muted-foreground">
            The battle ends when either side&apos;s health reaches 0, or when a decisive result is reached. You can
            also end it early.
          </p>
          <p className="text-xs text-muted-foreground">
            AI-generated battle. Your moves are sent to your AI model.
          </p>
        </CardContent>
      </Card>

      {!session.isActive && (
        <div role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm">
          <p className="flex items-center gap-1.5 font-semibold">
            <Flag className="h-4 w-4" />
            Mission concluded
          </p>
          <p className="mt-1 text-muted-foreground">{session.terminationReason}</p>
          <p className="mt-1 font-medium">Final average score: {averageText}.</p>
          <p className="mt-2 text-muted-foreground">To play again, set up a new battle in the form.</p>
        </div>
      )}

      <div className="space-y-4 xl:grid xl:grid-cols-2 xl:items-start xl:gap-4 xl:space-y-0">
        <div className="min-w-0 space-y-4">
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
                    <Button type="button" onClick={onRetryOpening} className="h-11 gap-1.5 sm:h-8">
                      <RotateCw className="h-4 w-4" />
                      Prepare the first challenge
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {challenge && session.isActive && (
            <Card>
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
                    <MarkdownContent content={challenge.intel} listen={false} className="text-sm text-muted-foreground" />
                  </Disclosure>
                )}

                <div className="space-y-2 border-t border-border pt-3">
                  <Label htmlFor="battle_move" className="text-sm font-medium">
                    Your move
                  </Label>
                  <VoiceTextarea
                    id="battle_move"
                    value={session.draft}
                    onChange={(event) => onDraftChange(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="What is your move? Walk through your tactical decision…"
                    disabled={isPending}
                    aria-label="Your move"
                    rows={4}
                    className="min-h-24 resize-y bg-transparent"
                  />
                  <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                    <span>
                      A strong move answers the challenge, uses your real strengths, and adapts to the
                      opponent&apos;s tactic.
                    </span>
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-muted-foreground">
                      {session.draft.trim() ? "Ctrl or ⌘ + Enter commits the move." : "Write a move to commit it."}
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        onClick={commit}
                        disabled={!canCommit}
                        className="h-11 gap-1.5 sm:h-8"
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
        </div>

        <div ref={resultRef} className="min-w-0 space-y-4">
          <Disclosure
            defaultOpen={session.roundNumber <= 1}
            title={
              <span className="flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-primary" />
                Mission
              </span>
            }
          >
            <MarkdownContent content={session.missionObjective} listen={false} className="text-sm" />
            {session.rulesOfEngagement.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {session.rulesOfEngagement.map((rule) => (
                  <Badge key={rule} variant="outline" className="h-auto whitespace-normal text-left">
                    {rule}
                  </Badge>
                ))}
              </div>
            )}
          </Disclosure>

          {hasOpponentNotes && (
            <Disclosure
              title={
                <span className="flex items-center gap-1.5">
                  <Brain className="h-4 w-4 text-primary" />
                  What the opponent knows
                </span>
              }
            >
              {session.opponentStrategy.trim() && (
                <div className="space-y-1">
                  <p className="font-medium">Plan:</p>
                  <MarkdownContent content={session.opponentStrategy} listen={false} className="text-sm" />
                </div>
              )}
              {session.opponentFirstImpression.trim() && (
                <div className="space-y-1">
                  <p className="font-medium">First impression:</p>
                  <MarkdownContent content={session.opponentFirstImpression} listen={false} className="text-sm" />
                </div>
              )}
              {session.opponentLearningLog.trim() && (
                <div className="space-y-1 text-muted-foreground">
                  <p className="font-medium text-foreground">Notes on you:</p>
                  <MarkdownContent content={session.opponentLearningLog} listen={false} className="text-sm text-muted-foreground" />
                </div>
              )}
            </Disclosure>
          )}

          {lastEvaluation && (
            <Card>
              <CardContent className="space-y-3 p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">Last move: round {rounds[rounds.length - 1]?.round}</p>
                  <span className="text-lg font-bold tabular-nums">{Math.round(lastEvaluation.score * 100)}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Last move score"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(lastEvaluation.score * 100)}
                  className="h-2 overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-all motion-reduce:transition-none"
                    style={{ width: `${Math.min(100, lastEvaluation.score * 100)}%` }}
                  />
                </div>
                <Disclosure title="Your last move">
                  <p className="whitespace-pre-wrap break-words text-xs text-muted-foreground">{session.lastMove}</p>
                </Disclosure>
                <MarkdownContent content={lastEvaluation.feedback} listen={false} className="text-sm" />
                <ListenButton text={lastEvaluation.feedback} label="round feedback" />
                <Disclosure title="Narrative and impact">
                  <MarkdownContent content={lastEvaluation.narrative} listen={false} className="italic text-muted-foreground" />
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <Badge variant="outline">
                      You: {lastEvaluation.hp_delta_user >= 0 ? "+" : ""}
                      {lastEvaluation.hp_delta_user} HP
                    </Badge>
                    <Badge variant="outline">
                      Opponent: {lastEvaluation.hp_delta_opponent >= 0 ? "+" : ""}
                      {lastEvaluation.hp_delta_opponent} HP
                    </Badge>
                  </div>
                  <MarkdownContent content={lastEvaluation.battlefield_shift} listen={false} className="text-muted-foreground" />
                </Disclosure>
                <ResultActions
                  filename="battleground-round"
                  getText={() =>
                    [
                      `# Battleground, round ${rounds[rounds.length - 1]?.round ?? ""}`,
                      `**Mission:** ${session.missionObjective}`,
                      `**Score:** ${Math.round(lastEvaluation.score * 100)}% (average ${averageText})`,
                      `**HP:** you ${session.userHealth}, opponent ${session.opponentHealth}`,
                      `## Your move\n${session.lastMove}`,
                      `## Feedback\n${lastEvaluation.feedback}`,
                      `## Narrative\n${lastEvaluation.narrative}`,
                      `## Battlefield shift\n${lastEvaluation.battlefield_shift}`,
                      !session.isActive ? `**Mission concluded:** ${session.terminationReason}` : "",
                    ]
                      .filter(Boolean)
                      .join("\n\n")
                  }
                />
              </CardContent>
            </Card>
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
                    <p className="mt-1 break-words text-muted-foreground">{item.move}</p>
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
