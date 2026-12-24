// src/features/practice/negotiation/components/results/NegotiationBoard.tsx
/**
 * The negotiation on screen: the brief, the chat with the opponent, and the coach. The coach sits
 * beside the chat, not inside it. The composer has two actions:
 *  - Send: the message goes to the opponent, who replies in the chat.
 *  - Ask coach first: the draft goes to the coach only. The NPC does not see it, and the text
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

const OUTCOMES = ["We reached a deal", "No deal, I walked away", "Stopped before agreeing"];

/** Below lg the board is one column, so whatever the user needs next may be off screen. */
function revealOnNarrow(element: HTMLElement | null, block: ScrollLogicalPosition) {
  if (!element || !window.matchMedia("(max-width: 1023.98px)").matches) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block });
}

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
  /** Starts the same brief again. */
  onRetry: () => void;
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
  onRetry,
}: NegotiationBoardProps) {
  const [ending, setEnding] = useState(false);
  const [outcome, setOutcome] = useState("");

  const { scenario, draft, reviews } = session;
  const isBusy = turnPending || reviewPending || evaluatePending;
  const hasSpoken = session.history.some((item) => item.role === "user");
  // Show the message as soon as it is sent. The box holds the same text until the reply arrives.
  const messages = turnPending ? [...session.log, { role: "user" as const, content: draft.trim() }] : session.log;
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
    revealOnNarrow(composerRef.current, "nearest");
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

  // The coach sits below the chat, so bring it into view after each new review.
  const coachRef = useRef<HTMLDivElement>(null);
  const seenReviews = useRef(reviews.length);
  useEffect(() => {
    const before = seenReviews.current;
    seenReviews.current = reviews.length;
    if (reviews.length <= before || !coachRef.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const narrow = window.matchMedia("(max-width: 1023.98px)").matches;
    coachRef.current.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: narrow ? "start" : "nearest" });
  }, [reviews.length]);

  // "End & evaluate" is at the top of the board; the question it opens is under the chat.
  const composerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ending) revealOnNarrow(composerRef.current, "nearest");
  }, [ending]);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="min-w-0 flex-1 text-base font-semibold max-sm:basis-full">{scenario.title}</h2>
            {!session.complete && !ending && (
              <Button
                type="button"
                variant="outline"
                className="h-11 max-lg:h-11! gap-1.5 lg:h-8"
                disabled={isBusy || !hasSpoken}
                title={hasSpoken ? undefined : "Reply at least once first"}
                onClick={() => setEnding(true)}
              >
                <Flag className="h-4 w-4" />
                End &amp; evaluate
              </Button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs capitalize max-lg:hidden">
            <Badge variant="secondary" className="h-auto max-w-full whitespace-normal">{scenario.difficulty}</Badge>
            <Badge variant="secondary" className="h-auto max-w-full whitespace-normal">Stakes: {scenario.stakes}</Badge>
            <Badge variant="secondary" className="h-auto max-w-full whitespace-normal">{scenario.domain}</Badge>
            <Badge variant="secondary" className="h-auto max-w-full whitespace-normal">Opponent: {scenario.opponent_style}</Badge>
          </div>
          {/* Your brief stays open; the scenario and opponent details are one tap away, so the chat is reachable sooner. */}
          <div className="space-y-1 rounded-lg bg-muted/50 p-3 text-sm">
            <p className="text-xs font-semibold text-muted-foreground">You: {scenario.your_role}</p>
            <div>
              <p className="font-medium">Goal:</p>
              <MarkdownContent size="compact" content={scenario.your_goal} listen={false} className="text-sm" />
            </div>
            <div className="text-muted-foreground max-lg:hidden">
              <p className="font-medium text-foreground">Constraints:</p>
              <MarkdownContent size="compact" content={scenario.your_constraints} listen={false} className="text-sm text-muted-foreground" />
            </div>
            {scenario.your_walk_away && (
              <div>
                <p className="font-medium">Walk away if:</p>
                <MarkdownContent size="compact" content={scenario.your_walk_away} listen={false} className="text-sm" />
              </div>
            )}
          </div>
          <Disclosure title="Background and issues on the table" className="max-lg:[&>summary]:min-h-11">
            {/* Phones and tablets keep the brief short, so the settings and constraints move in here. */}
            <div className="space-y-2 lg:hidden">
              <div className="flex flex-wrap gap-1.5 text-xs capitalize">
                <Badge variant="secondary" className="h-auto max-w-full whitespace-normal">{scenario.difficulty}</Badge>
                <Badge variant="secondary" className="h-auto max-w-full whitespace-normal">Stakes: {scenario.stakes}</Badge>
                <Badge variant="secondary" className="h-auto max-w-full whitespace-normal">{scenario.domain}</Badge>
                <Badge variant="secondary" className="h-auto max-w-full whitespace-normal">Opponent: {scenario.opponent_style}</Badge>
              </div>
              <p className="font-medium">Your constraints:</p>
              <MarkdownContent size="compact" content={scenario.your_constraints} listen={false} className="text-sm text-muted-foreground" />
            </div>
            <MarkdownContent size="compact" content={scenario.context} listen={false} className="text-muted-foreground" />
            <p className="font-medium">You are talking to: {scenario.opponent_role}</p>
            <MarkdownContent size="compact" content={scenario.key_issues.map((issue) => `- ${issue}`).join("\n")} listen={false} className="text-sm" />
            <p className="text-xs text-muted-foreground">Their goal and limits stay hidden until the debrief. Ask questions to find them.</p>
          </Disclosure>
          <p className="text-xs text-muted-foreground">
            AI-generated negotiation. Your messages and drafts are sent to your AI model.
          </p>
        </CardContent>
      </Card>

      {session.report && (
        <NegotiationReport
          report={session.report}
          outcome={session.finalOutcome}
          scenario={scenario}
          position={session.position}
          onRetry={onRetry}
        />
      )}

      <div className="space-y-4">
        <Card className="min-w-0 max-lg:overflow-visible">
          <CardContent className="p-0">
            <ChatTranscript
              messages={messages}
              isPending={turnPending}
              emptyDescription={`${scenario.opponent_role} opens the conversation below.`}
              className="max-lg:h-[min(45dvh,28rem)] max-lg:min-h-48"
            />

            {session.complete ? (
              <div className="flex items-center gap-2 border-t p-3">
                <Gavel className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Session closed. The debrief is above.</span>
              </div>
            ) : ending ? (
              <div ref={composerRef} className="scroll-mb-4 space-y-2 border-t p-3">
                <label htmlFor="negotiation_outcome" className="text-sm font-medium">
                  How did the negotiation end?
                </label>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick answers">
                  {OUTCOMES.map((item) => (
                    <Button
                      key={item}
                      type="button"
                      variant="outline"
                      className="h-11 max-lg:h-11! rounded-full text-xs aria-pressed:border-primary aria-pressed:bg-primary/10 lg:h-7"
                      aria-pressed={outcome === item}
                      disabled={isBusy}
                      onClick={() => setOutcome(item)}
                    >
                      {item}
                    </Button>
                  ))}
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <VoiceTextarea
                    id="negotiation_outcome"
                    value={outcome}
                    onChange={(event) => setOutcome(event.target.value)}
                    placeholder="Pick one above, or add the terms"
                    readOnly={isBusy}
                    voice={!isBusy}
                    wrapperClassName="flex-1"
                    className="min-h-11 w-full resize-none bg-transparent"
                  />
                  {/* Read-only (not disabled) while waiting, so keyboard focus stays in the field. */}
                  <Button
                    type="button"
                    className="h-11 max-lg:h-11! gap-1.5 lg:h-8"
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
                    <Button type="button" variant="ghost" className="h-11 max-lg:h-11! lg:h-8" onClick={onStopWaiting}>
                      Stop waiting
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 max-lg:h-11! lg:h-8"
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
              <div
                ref={composerRef}
                className="scroll-mb-4 space-y-2 rounded-b-xl border-t bg-card p-3 max-lg:[@media(min-height:600px)]:sticky max-lg:[@media(min-height:600px)]:bottom-0 max-lg:[@media(min-height:600px)]:z-10 max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom))]"
              >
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
                    Enter sends. Ctrl+Enter asks the coach first. The coach is private.
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:flex">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 max-lg:h-11! gap-1.5 lg:h-8"
                      disabled={!canSend}
                      onClick={reviewWithCoach}
                    >
                      {reviewPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <GraduationCap className="h-4 w-4" />}
                      {reviewPending ? "Reviewing…" : "Ask coach first"}
                    </Button>
                    <Button type="button" className="h-11 max-lg:h-11! gap-1.5 lg:h-8" disabled={!canSend} onClick={submitToNpc}>
                      {turnPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      {turnPending ? "Waiting…" : "Send"}
                    </Button>
                  </div>
                </div>
                {turnPending && (
                  <p role="status" className="text-sm text-muted-foreground">
                    {scenario.opponent_role} is replying…
                  </p>
                )}
                {(turnPending || reviewPending) && (
                  <Button type="button" variant="ghost" className="h-11 max-lg:h-11! w-full sm:w-auto lg:h-8" onClick={onStopWaiting}>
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

        {(reviews.length > 0 || reviewPending || reviewError) && (
          <div ref={coachRef} className="min-w-0 scroll-mt-[calc(var(--navbar-height,4rem)+1rem)]">
            <CoachPanel
              reviews={reviews}
              isPending={reviewPending}
              error={reviewError}
              onUseRewrite={session.complete || ending ? undefined : useRewrite}
            />
          </div>
        )}
      </div>
    </div>
  );
}
