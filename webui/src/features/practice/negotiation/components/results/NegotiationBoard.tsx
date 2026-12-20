// src/features/practice/negotiation/components/results/NegotiationBoard.tsx
/**
 * The negotiation on screen: the brief, the chat with the opponent, and the coach. The coach sits
 * beside the chat, not inside it. The composer has two actions:
 *  - Submit to NPC: the message goes to the opponent, who replies in the chat.
 *  - Review with coach: the draft goes to the coach only. The NPC does not see it, and the text
 *    stays in the box so the trainee can revise and try again.
 */
"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VoiceTextarea } from "@/features/voice";
import { Flag, GraduationCap, Gavel, Loader2, Send } from "lucide-react";
import { ChatTranscript } from "@/features/practice/components/chat/ChatTranscript";
import type { NegotiationSession } from "../../types";
import { NegotiationReport } from "./NegotiationReport";
import { CoachPanel } from "./CoachPanel";

interface NegotiationBoardProps {
  session: NegotiationSession;
  turnPending: boolean;
  reviewPending: boolean;
  evaluatePending: boolean;
  turnError: string | null;
  reviewError: string | null;
  evaluateError: string | null;
  onDraftChange: (draft: string) => void;
  onSubmitToNpc: (message: string) => void;
  onReview: (draft: string) => void;
  onEvaluate: (outcome: string) => void;
}

export function NegotiationBoard({
  session,
  turnPending,
  reviewPending,
  evaluatePending,
  turnError,
  reviewError,
  evaluateError,
  onDraftChange,
  onSubmitToNpc,
  onReview,
  onEvaluate,
}: NegotiationBoardProps) {
  const [ending, setEnding] = useState(false);
  const [outcome, setOutcome] = useState("");

  const { scenario, draft, reviews } = session;
  const isBusy = turnPending || reviewPending || evaluatePending;
  const canSend = draft.trim().length > 0 && !isBusy && !session.complete;

  const submitToNpc = () => {
    if (canSend) onSubmitToNpc(draft.trim());
  };
  const reviewWithCoach = () => {
    if (canSend) onReview(draft.trim());
  };
  const submitOutcome = () => {
    if (outcome.trim().length === 0 || isBusy) return;
    onEvaluate(outcome.trim());
  };

  // Enter submits to the NPC. Ctrl+Enter (Cmd+Enter on Mac) asks the coach instead. Shift+Enter is a newline.
  const handleDraftKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    if (event.ctrlKey || event.metaKey) reviewWithCoach();
    else submitToNpc();
  };

  // On narrow screens the coach sits below the chat, so bring it into view after each new review.
  const coachRef = useRef<HTMLDivElement>(null);
  const seenReviews = useRef(reviews.length);
  useEffect(() => {
    const before = seenReviews.current;
    seenReviews.current = reviews.length;
    if (reviews.length <= before || !coachRef.current) return;
    if (window.matchMedia("(min-width: 1280px)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    coachRef.current.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [reviews.length]);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="text-sm font-semibold capitalize">{scenario.title}</p>
            {!session.complete && !ending && (
              <Button
                type="button"
                variant="outline"
                className="h-11 gap-1.5 sm:h-8"
                disabled={isBusy}
                onClick={() => setEnding(true)}
              >
                <Flag className="h-4 w-4" />
                End &amp; evaluate
              </Button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs capitalize">
            <Badge variant="secondary">{scenario.difficulty}</Badge>
            <Badge variant="secondary">Stakes: {scenario.stakes}</Badge>
            <Badge variant="secondary">{scenario.domain}</Badge>
            <Badge variant="secondary">Opponent: {scenario.opponent_style}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">{scenario.context}</p>
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="space-y-1 rounded-lg bg-muted/50 p-3">
              <p className="text-xs font-semibold text-muted-foreground">You: {scenario.your_role}</p>
              <p>
                <span className="font-medium">Goal:</span> {scenario.your_goal}
              </p>
              <p className="text-muted-foreground">
                <span className="font-medium text-foreground">Constraints:</span> {scenario.your_constraints}
              </p>
            </div>
            <div className="space-y-1 rounded-lg bg-muted/50 p-3">
              <p className="text-xs font-semibold text-muted-foreground">Opponent: {scenario.opponent_role}</p>
              <p>
                <span className="font-medium">Goal:</span> {scenario.opponent_goal}
              </p>
              <p className="text-muted-foreground">
                <span className="font-medium text-foreground">Constraints:</span> {scenario.opponent_constraints}
              </p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Issues on the table:</span> {scenario.key_issues.join(" · ")}
          </p>
          <p className="text-xs text-muted-foreground">
            AI-generated negotiation. Your messages and drafts are sent to your AI model.
          </p>
        </CardContent>
      </Card>

      {session.report && <NegotiationReport report={session.report} outcome={session.finalOutcome} />}

      <div className="space-y-4 xl:grid xl:grid-cols-2 xl:items-start xl:gap-4 xl:space-y-0">
        <Card className="min-w-0">
          <CardContent className="p-0">
            <ChatTranscript
              messages={session.log}
              isPending={turnPending}
              emptyDescription={`${scenario.opponent_role} opens the conversation below.`}
            />

            {session.complete ? (
              <div className="flex items-center gap-2 border-t p-3">
                <Gavel className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Session closed — {session.finalOutcome}.</span>
              </div>
            ) : ending ? (
              <div className="space-y-2 border-t p-3">
                <p className="text-sm font-medium">How did the negotiation end?</p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <VoiceTextarea
                    value={outcome}
                    onChange={(event) => setOutcome(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey && outcome.trim() && !isBusy) {
                        event.preventDefault();
                        submitOutcome();
                      }
                    }}
                    placeholder="e.g. agreement at $165k base plus two remote days"
                    disabled={isBusy}
                    wrapperClassName="flex-1"
                    aria-label="How the negotiation ended"
                    className="min-h-11 w-full resize-none bg-transparent"
                  />
                  <Button
                    type="button"
                    className="h-11 gap-1.5 sm:h-8"
                    disabled={outcome.trim().length === 0 || isBusy}
                    onClick={submitOutcome}
                  >
                    {evaluatePending && <Loader2 className="h-4 w-4 animate-spin" />}
                    {evaluatePending ? "Evaluating…" : "Evaluate session"}
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-11 sm:h-8"
                  disabled={isBusy}
                  onClick={() => setEnding(false)}
                >
                  Keep negotiating
                </Button>
                {evaluateError && (
                  <p role="alert" className="text-sm text-destructive">
                    {evaluateError}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2 border-t p-3">
                <VoiceTextarea
                  value={draft}
                  onChange={(event) => onDraftChange(event.target.value)}
                  onKeyDown={handleDraftKeyDown}
                  placeholder="Write your message or draft…"
                  aria-label="Your message or draft"
                  rows={3}
                  disabled={turnPending}
                  className="min-h-20 resize-none bg-transparent"
                />
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    Enter submits to the opponent. Ctrl+Enter reviews with the coach first.
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:flex">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 gap-1.5 sm:h-8"
                      disabled={!canSend}
                      onClick={reviewWithCoach}
                    >
                      {reviewPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <GraduationCap className="h-4 w-4" />}
                      {reviewPending ? "Reviewing…" : "Review with coach"}
                    </Button>
                    <Button type="button" className="h-11 gap-1.5 sm:h-8" disabled={!canSend} onClick={submitToNpc}>
                      {turnPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      {turnPending ? "Waiting…" : "Submit to NPC"}
                    </Button>
                  </div>
                </div>
                {turnError && (
                  <p role="alert" className="text-sm text-destructive">
                    {turnError}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <div ref={coachRef} className="min-w-0">
          <CoachPanel
            reviews={reviews}
            isPending={reviewPending}
            error={reviewError}
            onUseRewrite={onDraftChange}
          />
        </div>
      </div>
    </div>
  );
}
