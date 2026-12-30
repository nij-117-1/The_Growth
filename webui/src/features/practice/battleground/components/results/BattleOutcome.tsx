/** A finished battle: the result, the after-action review, and a way to play again. */
"use client";

import { Flag, GraduationCap, Loader2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { averageScorePercent } from "../../lib/archive";
import { battleReport } from "../../lib/report";
import { callSummary } from "../../lib/progress";
import type { BattlegroundSession } from "../../types";

interface BattleOutcomeProps {
  session: BattlegroundSession;
  reviewPending: boolean;
  reviewError: string | null;
  starting: boolean;
  onReview: () => void;
  onStop: () => void;
  onPlayAgain: () => void;
}

export function BattleOutcome({
  session,
  reviewPending,
  reviewError,
  starting,
  onReview,
  onStop,
  onPlayAgain,
}: BattleOutcomeProps) {
  const average = averageScorePercent(session.rounds);
  const title =
    session.opponentHealth <= 0 ? "Victory" : session.userHealth <= 0 ? "Defeat" : "Battle over";
  const calls = callSummary(session.rounds);
  const canReview = session.rounds.length > 0 && !session.debrief;

  return (
    <>
      <Card className="border-primary/30 py-0">
        <CardContent className="space-y-3 p-4 sm:p-5">
          <div role="status" className="space-y-1">
            <h3 className="flex items-center gap-1.5 text-base font-semibold">
              <Flag className="h-4 w-4 text-primary" aria-hidden />
              {title}
              {average === null ? "" : ` · average score ${average}%`}
            </h3>
            <p className="text-sm text-muted-foreground">{session.terminationReason}</p>
            {calls && <p className="text-sm">{calls}</p>}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            {canReview && (
              <Button type="button" onClick={onReview} disabled={reviewPending || starting} className="h-11 sm:h-11 gap-1.5 lg:h-9">
                {reviewPending ? (
                  <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
                ) : (
                  <GraduationCap className="h-4 w-4" />
                )}
                {reviewPending ? "Writing your review…" : "Review my decisions"}
              </Button>
            )}
            {reviewPending && (
              <Button type="button" variant="ghost" className="h-11 sm:h-11 lg:h-9" onClick={onStop}>
                Stop waiting
              </Button>
            )}
            <Button
              type="button"
              variant={canReview ? "outline" : "default"}
              onClick={onPlayAgain}
              disabled={reviewPending || starting}
              className="h-11 sm:h-11 gap-1.5 lg:h-9"
            >
              <RotateCw className="h-4 w-4" />
              Play again
            </Button>
          </div>
          {reviewError && (
            <p role="alert" className="text-sm text-destructive">
              {reviewError}
            </p>
          )}
        </CardContent>
      </Card>

      {session.debrief && (
        <section aria-label="After-action review" className="space-y-3">
          <p className="text-xs text-muted-foreground">After-action review, written by AI. Check it against your own judgement.</p>
          <MarkdownContent content={session.debrief} layout="cards" defaultOpen />
          <ResultActions filename="battleground-report" getText={() => battleReport(session)} />
        </section>
      )}
    </>
  );
}
