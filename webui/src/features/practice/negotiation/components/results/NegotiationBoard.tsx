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
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Flag, GraduationCap, Gavel, Loader2, Send } from "lucide-react";
import { ChatTranscript } from "@/features/practice/components/chat/ChatTranscript";
import { Disclosure } from "@/features/practice/components/Disclosure";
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
  /** Stops waiting for the opponent, coach or evaluation in flight. The text stays in the box. */
  onStopWaiting: () => void;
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
  onStopWaiting,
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

  // Loading a rewrite replaces the draft. Confirm first when the user has typed something else.
  const useRewrite = (text: string) => {
    const typed = draft.trim();
    if (typed && typed !== text.trim() && !window.confirm("Replace your draft with the coach's rewrite? Your current draft will be lost.")) {
      return;
    }
    onDraftChange(text);
  };

  // Enter submits to the NPC. Ctrl+Enter (Cmd+Enter on Mac) asks the coach instead. Shift+Enter is a newline.
  // Touch keyboards have no Ctrl or Cmd, and Enter should make a new line there, so the keys only apply with a fine pointer.
  const handleDraftKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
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
          {/* Your brief stays open; the scenario and opponent details are one tap away, so the chat is reachable sooner. */}
          <div className="space-y-1 rounded-lg bg-muted/50 p-3 text-sm">
            <p className="text-xs font-semibold text-muted-foreground">You: {scenario.your_role}</p>
            <div>
              <p className="font-medium">Goal:</p>
              <MarkdownContent content={scenario.your_goal} listen={false} className="text-sm" />
            </div>
            <div className="text-muted-foreground">
              <p className="font-medium text-foreground">Constraints:</p>
              <MarkdownContent content={scenario.your_constraints} listen={false} className="text-sm text-muted-foreground" />
            </div>
          </div>
          <Disclosure title="Opponent, context and issues on the table">
            <MarkdownContent content={scenario.context} listen={false} className="text-muted-foreground" />
            <div className="space-y-1 rounded-lg bg-muted/50 p-3">
              <p className="text-xs font-semibold text-muted-foreground">Opponent: {scenario.opponent_role}</p>
              <div>
                <p className="font-medium">Goal:</p>
                <MarkdownContent content={scenario.opponent_goal} listen={false} className="text-sm" />
              </div>
              <div className="text-muted-foreground">
                <p className="font-medium text-foreground">Constraints:</p>
                <MarkdownContent content={scenario.opponent_constraints} listen={false} className="text-sm text-muted-foreground" />
              </div>
            </div>
            <div className="text-xs text-muted-foreground">
              <p className="font-medium text-foreground">Issues on the table:</p>
              <MarkdownContent content={scenario.key_issues.join(" · ")} listen={false} className="text-xs text-muted-foreground" />
            </div>
          </Disclosure>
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
                <label htmlFor="negotiation_outcome" className="text-sm font-medium">
                  How did the negotiation end?
                </label>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <VoiceTextarea
                    id="negotiation_outcome"
                    value={outcome}
                    onChange={(event) => setOutcome(event.target.value)}
                    placeholder="e.g. agreement at $165k base plus two remote days"
                    readOnly={isBusy}
                    voice={!isBusy}
                    wrapperClassName="flex-1"
                    className="min-h-11 w-full resize-none bg-transparent"
                  />
                  {/* Read-only (not disabled) while waiting, so keyboard focus stays in the field. */}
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
                {evaluatePending ? (
                  <>
                    <p role="status" className="text-sm text-muted-foreground">
                      Scoring the session against the transcript. This can take a moment.
                    </p>
                    <Button type="button" variant="ghost" className="h-11 sm:h-8" onClick={onStopWaiting}>
                      Stop waiting
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 sm:h-8"
                    disabled={isBusy}
                    onClick={() => setEnding(false)}
                  >
                    Keep negotiating
                  </Button>
                )}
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
                  readOnly={turnPending}
                  voice={!turnPending}
                  className="min-h-20 resize-none bg-transparent"
                />
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="hidden text-xs text-muted-foreground [@media(pointer:fine)]:block">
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
                      {turnPending ? "Waiting…" : "Submit to opponent"}
                    </Button>
                  </div>
                </div>
                {turnPending && (
                  <p role="status" className="text-sm text-muted-foreground">
                    {scenario.opponent_role} is replying. Your message is in the chat once the reply arrives.
                  </p>
                )}
                {(turnPending || reviewPending) && (
                  <Button type="button" variant="ghost" className="h-11 w-full sm:h-8 sm:w-auto" onClick={onStopWaiting}>
                    Stop waiting
                  </Button>
                )}
                {turnError && (
                  <p role="alert" className="text-sm text-destructive">
                    {turnError}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <div ref={coachRef} className="min-w-0 scroll-mt-[calc(var(--navbar-height,4rem)+1rem)]">
          <CoachPanel
            reviews={reviews}
            isPending={reviewPending}
            error={reviewError}
            onUseRewrite={session.complete || ending ? undefined : useRewrite}
          />
        </div>
      </div>
    </div>
  );
}
