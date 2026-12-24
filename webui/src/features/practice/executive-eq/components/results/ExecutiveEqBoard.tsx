// src/features/practice/executive-eq/components/results/ExecutiveEqBoard.tsx
/**
 * The in-progress Executive EQ simulation. The chat holds only the conversation. Coach feedback and
 * the debrief sit beside it. The composer sends a reply to the coach or to the NPC, and can show a
 * suggested reply that the user may copy into the draft (it is never sent by itself).
 */
"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Bot, Check, Copy, Lightbulb, Loader2, Send, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { VoiceTextarea } from "@/features/voice";
import { ChatTranscript } from "@/features/practice/components/chat/ChatTranscript";
import { transcriptMarkdown } from "../../lib/debrief";
import type { ExecutiveEqSession, ProgressEntry } from "../../types";
import { CoachFeedbackPanel } from "./CoachFeedbackPanel";
import { DebriefPanel } from "./DebriefPanel";

interface ExecutiveEqBoardProps {
  session: ExecutiveEqSession;
  isCoachPending: boolean;
  isNpcPending: boolean;
  coachError: string | null;
  npcError: string | null;
  /** A suggested reply for the NPC's current line, or null. */
  hintText: string | null;
  isHintPending: boolean;
  hintError: string | null;
  progress: ProgressEntry[];
  onDraftChange: (draft: string) => void;
  onSubmitToCoach: (response: string) => void;
  onSubmitToNpc: (response: string) => void;
  onRequestHint: () => void;
  onUseHint: (hint: string) => void;
  onClearProgress: () => void;
  /** Stops waiting for the coach or the NPC. The draft is kept; the server call may still finish. */
  onStopCoach: () => void;
  onStopNpc: () => void;
}

/** A short quote of a reply, for the "last sent to coach" note. */
function preview(text: string, max = 90): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max).trimEnd()}…` : clean;
}

/**
 * Brings the coach panel into view on phones and tablets, where it sits under the chat. The top
 * offset clears the sticky navbar so the heading is not hidden under it.
 */
function scrollToCoach(panel: HTMLElement | null) {
  if (!panel || window.matchMedia("(min-width: 1280px)").matches) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  panel.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

export function ExecutiveEqBoard({
  session,
  isCoachPending,
  isNpcPending,
  coachError,
  npcError,
  hintText,
  isHintPending,
  hintError,
  progress,
  onDraftChange,
  onSubmitToCoach,
  onSubmitToNpc,
  onRequestHint,
  onUseHint,
  onClearProgress,
  onStopCoach,
  onStopNpc,
}: ExecutiveEqBoardProps) {
  const { scenario, draft } = session;
  const npc = scenario.npc_profile;
  const isPending = isCoachPending || isNpcPending;
  const text = draft.trim();
  const canSend = text.length > 0 && !isPending;
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  // Which wait the user stopped, so the draft-kept notice names the right party.
  const [stopped, setStopped] = useState<"coach" | "npc" | null>(null);

  // On phones the coach panel is below the chat: bring it into view when a review starts (so its
  // loading status is seen) and when a new review arrives.
  const coachRef = useRef<HTMLDivElement>(null);
  const seenGrades = useRef(session.grades.length);
  useEffect(() => {
    const before = seenGrades.current;
    seenGrades.current = session.grades.length;
    if (session.grades.length > before) scrollToCoach(coachRef.current);
  }, [session.grades.length]);
  useEffect(() => {
    if (isCoachPending) scrollToCoach(coachRef.current);
  }, [isCoachPending]);

  const send = (target: "coach" | "npc", value: string) => {
    setStopped(null);
    if (target === "coach") onSubmitToCoach(value);
    else onSubmitToNpc(value);
  };

  const stopWaiting = (target: "coach" | "npc") => {
    setStopped(target);
    if (target === "coach") onStopCoach();
    else onStopNpc();
  };

  // Ctrl+Enter (Cmd+Enter on Mac) sends to the NPC. Plain Enter adds a line, so nothing is sent by accident.
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      if (canSend) send("npc", text);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(transcriptMarkdown(session));
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  };

  return (
    <div className="space-y-4 xl:grid xl:grid-cols-2 xl:items-start xl:gap-4 xl:space-y-0">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge className="h-auto max-w-full shrink whitespace-normal py-1 text-left">{scenario.scenario_title}</Badge>
          <span className="rounded-full border border-border px-2.5 py-0.5 font-medium">
            {npc.name} · {npc.title}
          </span>
          <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium">
            {scenario.difficulty_level}
          </span>
          <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium capitalize">
            {scenario.learning_focus.replace(/_/g, " ")}
          </span>
        </div>

        <Card>
          <CardContent className="grid gap-3 p-4 text-sm sm:grid-cols-2">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">The scene</p>
              <MarkdownContent content={scenario.setting_description} listen={false} className="text-sm" />
              <MarkdownContent content={scenario.initial_stakes} listen={false} className="pt-1 text-xs font-medium text-destructive" />
              <div className="pt-1 text-xs">
                <p className="font-medium">The scene now:</p>
                <MarkdownContent content={session.scenarioContext} listen={false} className="text-xs text-muted-foreground" />
              </div>
            </div>
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <Bot className="h-3.5 w-3.5" />
                {npc.name} · {npc.title}
                <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-foreground">AI-played</span>
              </p>
              {/* Closed by default: the hidden motive and tell are for the user to read from the subtext. */}
              <details className="group">
                <summary className="flex min-h-11 cursor-pointer select-none items-center rounded-md text-xs font-medium text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8">
                  Show personality, hidden motive and tell
                </summary>
                <div className="space-y-1 pt-1">
                  <div>
                    <p className="text-xs font-medium text-foreground">Personality:</p>
                    <MarkdownContent content={npc.personality} listen={false} className="text-xs text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-foreground">Hidden motive:</p>
                    <MarkdownContent content={npc.hidden_motive} listen={false} className="text-xs text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-foreground">Tell:</p>
                    <MarkdownContent content={npc.tell} listen={false} className="text-xs text-muted-foreground" />
                  </div>
                </div>
              </details>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2">
              <p className="text-xs font-medium text-muted-foreground">Conversation</p>
              <Button
                type="button"
                variant="ghost"
                className="h-11 gap-2 px-2 text-xs sm:h-9"
                onClick={handleCopy}
              >
                {copyState === "copied" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copyState === "copied" ? "Copied" : "Copy transcript"}
              </Button>
              <p role="status" className="sr-only">
                {copyState === "copied" ? "Transcript copied." : copyState === "failed" ? "Could not copy. Select the text instead." : ""}
              </p>
            </div>
            <ChatTranscript
              messages={session.log}
              isPending={isNpcPending}
              emptyDescription="The NPC's opening hook is shown here. Reply with subtext."
            />
            <div className="space-y-3 border-t border-border p-3">
              <VoiceTextarea
                value={draft}
                onChange={(event) => onDraftChange(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Say it without saying it…"
                aria-label="Your reply"
                disabled={isPending}
                className="min-h-24 resize-none bg-transparent"
              />
              {session.coach && (
                <p className="text-xs text-muted-foreground">
                  Coach last reviewed: <span className="italic">“{preview(session.coach.response)}”</span>. The feedback
                  is in the panel.
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 w-full gap-2 sm:h-9"
                    disabled={!canSend}
                    onClick={() => send("coach", text)}
                  >
                    {isCoachPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    {isCoachPending ? "Coach is reviewing…" : "Submit to coach"}
                  </Button>
                  {isCoachPending && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-11 w-full sm:h-9"
                      onClick={() => stopWaiting("coach")}
                    >
                      Stop waiting
                    </Button>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Get feedback on this reply, then revise it and resubmit. The NPC does not respond.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Button
                    type="button"
                    className="h-11 w-full gap-2 sm:h-9"
                    disabled={!canSend}
                    onClick={() => send("npc", text)}
                  >
                    {isNpcPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    {isNpcPending ? "Waiting for the NPC…" : "Submit to NPC"}
                  </Button>
                  {isNpcPending && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-11 w-full sm:h-9"
                      onClick={() => stopWaiting("npc")}
                    >
                      Stop waiting
                    </Button>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Send the reply into the scene. The NPC answers in the chat. Ctrl+Enter (⌘+Enter on Mac) sends here.
                  </p>
                </div>
              </div>
              {stopped && !isPending && (
                <p role="status" className="rounded-lg border border-border bg-muted/50 p-3 text-sm text-muted-foreground">
                  Stopped waiting for the {stopped === "coach" ? "coach" : "NPC"}. Your draft is kept. The server may still
                  finish, but nothing new is shown.
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                The NPC and the coach are AI-generated. Your reply and the conversation so far are sent to the AI model.
                Do not enter personal or confidential details.
              </p>

              <div className="space-y-2">
                <Button
                  type="button"
                  variant="ghost"
                  className="h-11 gap-2 px-2 sm:h-9"
                  disabled={isPending || isHintPending}
                  onClick={onRequestHint}
                >
                  {isHintPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lightbulb className="h-4 w-4" />}
                  {isHintPending ? "Thinking of a reply…" : "Suggest a reply"}
                </Button>
                {hintError && (
                  <p role="alert" className="text-sm text-destructive">
                    {hintError}
                  </p>
                )}
                {hintText && (
                  <div className="space-y-2 rounded-lg border border-dashed border-primary/40 bg-primary/5 p-3">
                    <p className="text-xs font-medium text-primary">Suggested reply · AI-generated · not sent</p>
                    <MarkdownContent content={hintText} listen={false} className="text-sm" />
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 gap-2 sm:h-9"
                      onClick={() => onUseHint(hintText)}
                    >
                      Use as my draft
                    </Button>
                  </div>
                )}
              </div>

              {npcError && (
                <p role="alert" className="text-sm text-destructive">
                  {npcError}
                </p>
              )}
              {/* Announced once per NPC reply. */}
              <p role="status" className="sr-only">
                {isNpcPending ? "The NPC is responding." : ""}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="min-w-0 space-y-4">
        <div ref={coachRef} className="scroll-mt-[calc(var(--navbar-height)_+_1rem)]">
          <CoachFeedbackPanel
            review={session.coach}
            grades={session.grades}
            isPending={isCoachPending}
            error={coachError}
          />
        </div>
        <DebriefPanel grades={session.grades} progress={progress} onClearProgress={onClearProgress} />
      </div>
    </div>
  );
}
