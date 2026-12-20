// src/features/practice/battleground/components/results/BattlegroundBoard.tsx
/**
 * The battle on screen. Desktop: the current challenge and the move box on the left; the mission,
 * the last adjudication and the round history on the right. Phone: one column in the same order.
 */
"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VoiceTextarea, ListenButton } from "@/features/voice";
import { Loader2, Swords, Crosshair, FileText, Flag, History } from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Disclosure } from "@/features/practice/components/Disclosure";
import type { BattlegroundSession } from "../../types";

interface BattlegroundBoardProps {
  session: BattlegroundSession;
  isPending: boolean;
  error: string | null;
  onDraftChange: (draft: string) => void;
  onCommit: (move: string) => void;
}

function HealthBar({ label, value, opponent }: { label: string; value: number; opponent: boolean }) {
  return (
    <div className="flex-1 space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-muted-foreground">{value} HP</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full transition-all motion-reduce:transition-none ${
            opponent ? "bg-destructive" : "bg-primary"
          }`}
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

function label(text: string): string {
  return text.replace(/_/g, " ");
}

export function BattlegroundBoard({ session, isPending, error, onDraftChange, onCommit }: BattlegroundBoardProps) {
  const { context, currentChallenge: challenge, rounds, lastEvaluation } = session;
  const averageScore =
    rounds.length > 0 ? Math.round((rounds.reduce((sum, item) => sum + item.score, 0) / rounds.length) * 100) : null;
  const canCommit = session.draft.trim().length > 0 && !isPending && session.isActive && challenge !== null;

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
            <span className="text-sm font-medium tabular-nums">
              Average score: {averageScore === null ? "—" : `${averageScore}%`}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <HealthBar label="Your health" value={session.userHealth} opponent={false} />
            <HealthBar label="Opponent health" value={session.opponentHealth} opponent />
          </div>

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
          <p className="mt-1 font-medium">
            Final average score: {averageScore === null ? "—" : `${averageScore}%`}. Start a new battle to play again.
          </p>
        </div>
      )}

      <div className="space-y-4 xl:grid xl:grid-cols-2 xl:items-start xl:gap-4 xl:space-y-0">
        <div className="min-w-0 space-y-4">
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
                <p className="text-sm text-muted-foreground">{challenge.briefing}</p>
                <p className="rounded-lg bg-primary/5 p-3 text-sm font-medium">{challenge.challenge}</p>
                <p className="text-sm italic">{challenge.question}</p>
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
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">{challenge.intel}</p>
                  </Disclosure>
                )}

                <div className="space-y-2 border-t border-border pt-3">
                  <VoiceTextarea
                    value={session.draft}
                    onChange={(event) => onDraftChange(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="What is your move? Walk through your tactical decision…"
                    disabled={isPending}
                    aria-label="Your move"
                    rows={4}
                    className="min-h-24 resize-y bg-transparent"
                  />
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-muted-foreground">Ctrl+Enter commits the move.</p>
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
                  {error && (
                    <p role="alert" className="text-sm text-destructive">
                      {error}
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
            <p className="text-sm">{session.missionObjective}</p>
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

          {lastEvaluation && (
            <Card>
              <CardContent className="space-y-3 p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">Last move: round {rounds[rounds.length - 1]?.round}</p>
                  <span className="text-lg font-bold tabular-nums">{Math.round(lastEvaluation.score * 100)}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all motion-reduce:transition-none"
                    style={{ width: `${Math.min(100, lastEvaluation.score * 100)}%` }}
                  />
                </div>
                <p className="line-clamp-3 whitespace-pre-wrap break-words rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
                  {session.lastMove}
                </p>
                <p className="text-sm">{lastEvaluation.feedback}</p>
                <ListenButton text={lastEvaluation.feedback} label="round feedback" />
                <Disclosure title="Narrative and impact">
                  <p className="italic text-muted-foreground">{lastEvaluation.narrative}</p>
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
                  <p className="text-muted-foreground">{lastEvaluation.battlefield_shift}</p>
                </Disclosure>
                <ResultActions
                  filename="battleground-round"
                  getText={() =>
                    [
                      `# Battleground, round ${rounds[rounds.length - 1]?.round ?? ""}`,
                      `**Mission:** ${session.missionObjective}`,
                      `**Score:** ${Math.round(lastEvaluation.score * 100)}% (average ${averageScore ?? 0}%)`,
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
                    <p className="mt-1 line-clamp-2 break-words text-muted-foreground">{item.move}</p>
                  </li>
                ))}
              </ol>
            </Disclosure>
          )}
        </div>
      </div>
    </div>
  );
}
