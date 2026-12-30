/**
 * The meeting in progress: a short briefing, the conversation and the reply box, with the coach beside
 * them (below on phones). A reply can be checked by the coach first or said to the NPC. A suggested
 * reply or the coach's rewrite can be copied into the draft; nothing is ever sent by itself.
 */
"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Check, Copy, Lightbulb, Loader2, Plus, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { VoiceTextarea } from "@/features/voice";
import { ChatTranscript } from "@/features/practice/components/chat/ChatTranscript";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { transcriptMarkdown } from "../../lib/debrief";
import type { ExecutiveEqSession, ProgressEntry } from "../../types";
import { CoachFeedbackPanel } from "./CoachFeedbackPanel";
import { DebriefPanel } from "./DebriefPanel";
import { GradeTrail } from "./GradeTrail";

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
  onNewScenario: () => void;
  /** True right after a new meeting starts: move focus to its title. */
  focusTitle: boolean;
}

/**
 * Brings the coach panel into view on phones and tablets, where it sits under the chat. The top
 * offset clears the sticky navbar so the heading is not hidden under it.
 */
function scrollToCoach(panel: HTMLElement | null) {
  if (!panel || window.matchMedia("(min-width: 1024px)").matches) return;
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
  onNewScenario,
  focusTitle,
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
  const titleRef = useRef<HTMLHeadingElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  // The transcript scrolls itself into view on mount. Open the meeting at its briefing instead.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (focusTitle) titleRef.current?.focus({ preventScroll: true });
  }, [focusTitle]);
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

  // The coach's line goes into the reply box, which is above the coach panel on phones and tablets.
  const applyRewrite = (line: string) => {
    onUseHint(line);
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    composerRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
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
    <div className="mx-auto w-full max-w-6xl space-y-3">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">Executive EQ Simulator</p>
          <h1 ref={titleRef} tabIndex={-1} className="text-lg font-bold tracking-tight outline-none sm:text-xl">
            {scenario.scenario_title}
          </h1>
          <p className="text-xs text-muted-foreground">
            {scenario.difficulty_level} · <span className="capitalize">{scenario.learning_focus.replace(/_/g, " ")}</span> ·
            AI-generated
          </p>
        </div>
        <Button type="button" variant="outline" className="h-11 max-lg:h-11! shrink-0 gap-2 max-sm:w-11 max-sm:px-0 lg:h-9" onClick={onNewScenario}>
          <Plus className="h-4 w-4" aria-hidden />
          <span className="max-sm:sr-only">New meeting</span>
        </Button>
      </header>

      {/* Progress is visible here, not only in the panel below: the last grades from every meeting, oldest first. */}
      {progress.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-border bg-card px-3 py-2">
          <p className="text-xs font-medium text-muted-foreground">Your coach grades</p>
          <GradeTrail entries={progress.slice(-10)} />
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)] lg:items-start">
        <div className="min-w-0 space-y-3">
          <div className="space-y-1 rounded-lg border border-border bg-muted/40 p-3 text-sm">
            <p>
              <span className="font-semibold">You:</span> {scenario.user_role.replace(/\.+$/, "")}.{" "}
              <span className="font-semibold">Goal:</span> {scenario.narrative_arc.replace(/\.+$/, "")}.
            </p>
            <p>
              <span className="font-semibold">Across the table:</span> {npc.name}
              {npc.title ? `, ${npc.title}` : ""}
            </p>
          </div>
          <div className="grid grid-cols-2 items-start gap-2 max-lg:[&>details>summary]:min-h-11 max-sm:[&>details[open]]:col-span-2">
            <Disclosure title="Scene and stakes">
              <MarkdownContent content={scenario.setting_description} listen={false} className="text-sm" />
              <div>
                <p className="font-semibold">At stake</p>
                <MarkdownContent content={scenario.initial_stakes} listen={false} className="text-sm" />
              </div>
              {session.scenarioContext !== scenario.setting_description && (
                <div>
                  <p className="font-semibold">Right now</p>
                  <MarkdownContent content={session.scenarioContext} listen={false} className="text-sm" />
                </div>
              )}
            </Disclosure>
            {/* Closed by default: reading the motive from the subtext is the exercise. */}
            <Disclosure title="Spoiler: their hidden motive">
              {(
                [
                  ["Personality", npc.personality],
                  ["Hidden motive", npc.hidden_motive],
                  ["Tell", npc.tell],
                ] as const
              ).map(
                ([label, value]) =>
                  value && (
                    <div key={label}>
                      <p className="font-semibold">{label}</p>
                      <MarkdownContent content={value} listen={false} className="text-sm" />
                    </div>
                  ),
              )}
            </Disclosure>
          </div>

          <Card className="gap-0 py-0">
            <CardContent className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-border px-3">
                <h2 className="text-sm font-semibold">Conversation</h2>
                <Button type="button" variant="ghost" className="h-11 max-lg:h-11! gap-2 px-2 text-xs lg:h-9" onClick={handleCopy}>
                  {copyState === "copied" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copyState === "copied" ? "Copied" : "Copy transcript"}
                </Button>
              </div>
              <p role="status" className="sr-only">
                {copyState === "copied" ? "Transcript copied." : ""}
              </p>
              {copyState === "failed" && (
                <p role="alert" className="px-3 pt-2 text-xs text-destructive">
                  Could not copy. Select the text instead.
                </p>
              )}
              <ChatTranscript messages={session.log} isPending={isNpcPending} className="h-[min(32dvh,22rem)] min-h-44 max-lg:h-[min(36dvh,24rem)]" />
              <div ref={composerRef} className="scroll-mb-4 space-y-2 border-t border-border p-3">
                <VoiceTextarea
                  value={draft}
                  onChange={(event) => onDraftChange(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Say it without saying it…"
                  aria-label="Your reply"
                  disabled={isPending}
                  className="min-h-20 resize-none bg-transparent"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 max-lg:h-11! gap-2 px-2 lg:h-9"
                    disabled={isPending || isHintPending}
                    onClick={onRequestHint}
                  >
                    {isHintPending ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Lightbulb className="h-4 w-4" />}
                    {isHintPending ? "Thinking…" : "I’m stuck"}
                  </Button>
                  <div className="ml-auto flex flex-1 gap-2 sm:flex-none">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 max-lg:h-11! flex-1 gap-2 sm:flex-none lg:h-9"
                      disabled={!canSend}
                      onClick={() => send("coach", text)}
                    >
                      {isCoachPending ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Sparkles className="h-4 w-4" />}
                      Ask coach
                    </Button>
                    <Button
                      type="button"
                      className="h-11 max-lg:h-11! flex-1 gap-2 sm:flex-none lg:h-9"
                      disabled={!canSend}
                      onClick={() => send("npc", text)}
                    >
                      {isNpcPending ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Send className="h-4 w-4" />}
                      Say it
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  “Ask coach” checks your reply privately. “Say it” sends it
                  <span className="hidden sm:inline"> (Ctrl or ⌘ + Enter)</span>. Both go to the AI model, so leave out
                  confidential details.
                </p>
                {isPending && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 max-lg:h-11! w-full lg:h-9"
                    onClick={() => stopWaiting(isCoachPending ? "coach" : "npc")}
                  >
                    Stop waiting
                  </Button>
                )}
                {stopped && !isPending && (
                  <p role="status" className="rounded-lg border border-border bg-muted/50 p-3 text-sm text-muted-foreground">
                    Stopped waiting for the {stopped === "coach" ? "coach" : "reply"}. Your draft is kept.
                  </p>
                )}
                {npcError && (
                  <p role="alert" className="text-sm text-destructive">
                    {npcError}
                  </p>
                )}
                {hintError && (
                  <p role="alert" className="text-sm text-destructive">
                    {hintError}
                  </p>
                )}
                {hintText && (
                  <div className="space-y-2 rounded-lg border border-dashed border-primary/40 bg-primary/5 p-3">
                    <p className="text-xs font-medium text-primary">Suggested reply · AI-generated · not sent</p>
                    <MarkdownContent content={hintText} listen={false} className="text-sm" />
                    <Button type="button" variant="outline" className="h-11 max-lg:h-11! lg:h-9" onClick={() => onUseHint(hintText)}>
                      Use as my draft
                    </Button>
                  </div>
                )}
                {/* Announced once per NPC reply. */}
                <p role="status" className="sr-only">
                  {isNpcPending ? "Waiting for their reply." : ""}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-3">
          <div ref={coachRef} className="scroll-mt-[calc(var(--navbar-height)_+_1rem)]">
            <CoachFeedbackPanel
              review={session.coach}
              grades={session.grades}
              isPending={isCoachPending}
              error={coachError}
              disabled={isPending}
              onUseRewrite={applyRewrite}
            />
          </div>
          <DebriefPanel grades={session.grades} progress={progress} onClearProgress={onClearProgress} />
        </div>
      </div>
    </div>
  );
}
