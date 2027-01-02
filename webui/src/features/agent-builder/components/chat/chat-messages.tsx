// src/features/agent-builder/components/chat/chat-messages.tsx
/**
 * Scrollable message column for the active conversation: an empty state with
 * starter prompts, a loading state for saved history, the messages, and a
 * thinking indicator. It follows new output only while the reader is at the bottom.
 */
"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { isToolUIPart, type UIMessage } from "ai";
import { ArrowDown, Bot, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { userOrdinalOf, type VersionSet } from "../../lib/chat-branches";
import type { FeedbackReason, FeedbackRating } from "../../lib/message-feedback";
import type { FollowUp } from "../../prebuilt/types";
import type { ConceptsState } from "./cards/key-concepts";
import { MessageBubble } from "./message-bubble";

const NEAR_BOTTOM_PX = 120;

interface ChatMessagesProps {
  messages: UIMessage[];
  status: "submitted" | "streaming" | "ready" | "error";
  loadingHistory: boolean;
  agentName: string;
  agentDescription?: string;
  /** Example prompts from the agent's owner. None are shown when the list is empty. */
  starters?: string[];
  /** The start form of an empty conversation. */
  startForm?: React.ReactNode;
  /** Thumbs up or down per reply, by message id. */
  feedback: Record<string, FeedbackRating>;
  /** Why a thumbs-down reply was rated down, by message id. */
  feedbackReasons: Record<string, FeedbackReason>;
  onRate: (messageId: string, rating: FeedbackRating | null) => void;
  onRateReason: (messageId: string, reason: FeedbackReason) => void;
  adminPending: string[];
  onApproval: (approvalId: string, approved: boolean) => void;
  onOpenItem: (id: string) => void;
  onOpenCanvas: () => void;
  canBranch: boolean;
  /** Sends an edited message (ordinal of the user message, new text) as a branch. */
  onBranch: (userOrdinal: number, text: string) => void;
  versionsFor: (userOrdinal: number) => VersionSet | null;
  onOpenVersion: (threadId: string) => void;
  onStarter: (text: string) => void;
  /** Last message covered by the conversation summary. A divider follows it. */
  compressedThroughId?: string;
  /** Key concepts under replies, by message id. */
  concepts: Record<string, ConceptsState>;
  /** One-tap requests under the latest reply. */
  followUps?: FollowUp[];
  math?: boolean;
}

export function ChatMessages({
  messages,
  status,
  loadingHistory,
  agentName,
  agentDescription,
  starters,
  startForm,
  feedback,
  feedbackReasons,
  onRate,
  onRateReason,
  adminPending,
  onApproval,
  onOpenItem,
  onOpenCanvas,
  canBranch,
  onBranch,
  versionsFor,
  onOpenVersion,
  onStarter,
  compressedThroughId,
  concepts,
  followUps,
  math,
}: ChatMessagesProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = useState(true);
  const last = messages.at(-1);
  const lastHasOutput =
    last?.role === "assistant" && last.parts.some((part) => (part.type === "text" && part.text) || isToolUIPart(part));
  const thinking = status === "submitted" || (status === "streaming" && !lastHasOutput);

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX);
  }

  // Follow new output only if the reader hasn't scrolled away from the bottom.
  useEffect(() => {
    // An empty chat stays at the top, where its start form begins.
    if (!atBottom || messages.length === 0) return;
    bottomRef.current?.scrollIntoView({ behavior: status === "streaming" ? "auto" : "smooth" });
  }, [messages, status, atBottom]);

  function regenerateAt(index: number) {
    for (let j = index - 1; j >= 0; j -= 1) {
      const candidate = messages[j];
      if (candidate.role !== "user") continue;
      const text = candidate.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n");
      if (text.trim()) onBranch(userOrdinalOf(messages, j), text);
      return;
    }
  }

  function jumpToLatest() {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    setAtBottom(true);
  }

  const busy = status === "submitted" || status === "streaming";

  return (
    <div className="relative min-h-0 flex-1">
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      role="log"
      aria-label="Conversation"
      aria-busy={busy}
      className="h-full overflow-y-auto overscroll-y-contain"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-3 py-4 sm:px-6 md:gap-6 md:px-6 md:py-6">
        {loadingHistory && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Loading conversation...
          </div>
        )}

        {!loadingHistory && messages.length === 0 && (
          <div className="flex min-h-[16rem] flex-col items-center justify-center gap-6 py-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Bot className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-semibold">How can {agentName} help?</h3>
              {agentDescription && <p className="max-w-md text-sm text-muted-foreground">{agentDescription}</p>}
              {!startForm && <p className="text-sm text-muted-foreground">Ask a question or give it a task to begin.</p>}
            </div>
            {startForm}
            <div className="flex flex-wrap justify-center gap-2 max-md:w-full">
              {(starters ?? []).map((prompt) => (
                <Button
                  key={prompt}
                  variant="outline"
                  className="h-auto min-h-11 max-w-full whitespace-normal rounded-full px-4 py-2 text-left font-normal max-md:w-full max-md:justify-start max-md:rounded-xl"
                  onClick={() => onStarter(prompt)}
                >
                  {prompt}
                </Button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, index) => {
          const ordinal = message.role === "user" ? userOrdinalOf(messages, index) : -1;
          return (
            <Fragment key={message.id}>
              <MessageBubble
                message={message}
                agentName={agentName}
                adminPending={adminPending}
                onApproval={onApproval}
                onOpenItem={onOpenItem}
                onOpenCanvas={onOpenCanvas}
                canBranch={canBranch}
                onEdit={
                  message.role === "user"
                    ? (text) => onBranch(ordinal, text)
                    : undefined
                }
                onRegenerate={message.role === "assistant" ? () => regenerateAt(index) : undefined}
                rating={feedback[message.id]}
                reason={feedbackReasons[message.id]}
                onRate={message.role === "assistant" ? (rating) => onRate(message.id, rating) : undefined}
                onRateReason={message.role === "assistant" ? (reason) => onRateReason(message.id, reason) : undefined}
                versions={message.role === "user" ? versionsFor(ordinal) : null}
                onOpenVersion={onOpenVersion}
                concepts={concepts[message.id]}
                math={math}
                onSend={busy ? undefined : onStarter}
              />
              {message.id === compressedThroughId && (
                <div role="separator" className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" aria-hidden="true" />
                  Compressed here. The model gets a summary of what is above.
                  <span className="h-px flex-1 bg-border" aria-hidden="true" />
                </div>
              )}
            </Fragment>
          );
        })}

        {!busy && last?.role === "assistant" && followUps && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick replies">
            {followUps.map((followUp) => (
              <Button
                key={followUp.label}
                variant="outline"
                size="sm"
                className="h-11 rounded-full text-xs md:h-7"
                onClick={() => onStarter(followUp.message)}
              >
                {followUp.label}
              </Button>
            ))}
          </div>
        )}

        {thinking && (
          <div className="flex items-center gap-3">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary max-md:size-6">
              <Bot className="size-3.5" aria-hidden="true" />
            </div>
            <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Thinking...</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
    {!atBottom && messages.length > 0 && (
      <Button
        variant="outline"
        onClick={jumpToLatest}
        className="absolute bottom-3 left-1/2 h-11 -translate-x-1/2 gap-1.5 rounded-full bg-background px-4 shadow-md md:h-9"
      >
        <ArrowDown aria-hidden="true" />
        {busy ? "Jump to latest" : "Scroll to bottom"}
      </Button>
    )}
    </div>
  );
}
