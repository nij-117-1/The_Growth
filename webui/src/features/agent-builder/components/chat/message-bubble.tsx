// src/features/agent-builder/components/chat/message-bubble.tsx
/**
 * One chat message. Assistant replies are plain text with a small label, and user
 * messages sit in a soft bubble on the right. Each message has actions: copy for
 * replies; edit for user messages; regenerate for replies. A user message that has
 * other versions shows arrows to move between them. Tool calls render in the order
 * the agent produced them.
 */
"use client";

import { useState } from "react";
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { Bot, Check, ChevronLeft, ChevronRight, Copy, FileText, LayoutGrid, Workflow, Pencil, RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import type { ChatThread } from "../../lib/chat-threads";
import { FEEDBACK_REASONS, type FeedbackReason } from "../../lib/feedback-reasons";
import type { FeedbackRating } from "../../lib/message-feedback";
import { DIAGRAM_TOOL } from "../../lib/diagram";
import { isCardTool } from "../../lib/cards";
import { CUSTOM_CARD_PREFIX } from "../../lib/custom-cards";
import { canvasChange, itemName, readItem } from "../../lib/workspace";
import { KeyConcepts, type ConceptsState } from "./cards/key-concepts";
import { ToolCallCard } from "./tool-call-card";

export interface MessageVersions {
  members: ChatThread[];
  index: number;
}

interface MessageBubbleProps {
  message: UIMessage;
  agentName: string;
  adminPending: readonly string[];
  onApproval: (approvalId: string, approved: boolean) => void;
  /** Shows one card or diagram in the workspace. */
  onOpenItem: (id: string) => void;
  onOpenCanvas: () => void;
  /** False while the agent is busy or waiting for an approval, and for remote agents. */
  canBranch: boolean;
  /** User messages: resend the edited text as a new branch. */
  onEdit?: (text: string) => void;
  /** Replies: regenerate from the user message that prompted them. */
  onRegenerate?: () => void;
  versions?: MessageVersions | null;
  onOpenVersion: (threadId: string) => void;
  /** The user's thumbs up or down on this reply. */
  rating?: FeedbackRating;
  /** Replies only: sets the rating, or null to clear it. Omitted for user messages. */
  onRate?: (rating: FeedbackRating | null) => void;
  /** Why a thumbs-down reply was rated down. */
  reason?: FeedbackReason;
  /** Replies only: saves the reason for a thumbs down. */
  onRateReason?: (reason: FeedbackReason) => void;
  /** Replies only: the key concepts listed under it. */
  concepts?: ConceptsState;
  math?: boolean;
  /** Lets a card send a message. Absent while a reply is streaming. */
  onSend?: (message: string) => void;
}

function messageText(message: UIMessage) {
  return message.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n");
}

const ACTION_BUTTON =
  "size-11 text-muted-foreground hover:text-foreground md:size-8";

/** Always visible, unlike the hover actions: rating a reply is a deliberate step the user should find. */
function ReplyFeedback({
  rating,
  reason,
  onRate,
  onRateReason,
}: {
  rating?: FeedbackRating;
  reason?: FeedbackReason;
  onRate: (rating: FeedbackRating | null) => void;
  onRateReason?: (reason: FeedbackReason) => void;
}) {
  return (
    <div className="space-y-2 max-md:contents max-md:space-y-0">
      <div className="flex items-center gap-0.5 text-muted-foreground" role="group" aria-label="Rate this reply">
        <Button
          variant="ghost"
          size="icon"
          className="size-11 md:size-8"
          aria-pressed={rating === "up"}
          aria-label="Helpful"
          title="Helpful"
          onClick={() => onRate(rating === "up" ? null : "up")}
        >
          <ThumbsUp className={rating === "up" ? "text-emerald-600 dark:text-emerald-400" : undefined} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 md:size-8"
          aria-pressed={rating === "down"}
          aria-label="Not helpful"
          title="Not helpful"
          onClick={() => onRate(rating === "down" ? null : "down")}
        >
          <ThumbsDown className={rating === "down" ? "text-destructive" : undefined} />
        </Button>
      </div>
      {rating === "down" && onRateReason && (
        <fieldset className="space-y-1.5 max-md:w-full">
          <legend className="text-xs text-muted-foreground">What went wrong? (optional)</legend>
          <div className="flex flex-wrap gap-1.5">
            {FEEDBACK_REASONS.map((option) => (
              <Button
                key={option.value}
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={reason === option.value}
                className={cn("h-11 md:h-7 text-xs", reason === option.value && "border-primary bg-primary/10")}
                onClick={() => onRateReason(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}

export function MessageBubble({
  message,
  agentName,
  adminPending,
  onApproval,
  onOpenItem,
  onOpenCanvas,
  canBranch,
  onEdit,
  onRegenerate,
  versions,
  onOpenVersion,
  rating,
  onRate,
  reason,
  onRateReason,
  concepts,
  math,
  onSend,
}: MessageBubbleProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const text = messageText(message);
  const [draft, setDraft] = useState(text);
  const hasContent = message.parts.some((part) => (part.type === "text" && part.text) || isToolUIPart(part));
  if (!hasContent) return null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy to the clipboard");
    }
  }

  function submitEdit() {
    const next = draft.trim();
    if (!next || !onEdit) return;
    setEditing(false);
    onEdit(next);
  }

  // Always visible at reduced opacity, so the actions can be found without hovering. Hover and focus bring them to full strength.
  const actions = (
    <div className="flex items-center gap-0.5 opacity-70 transition-opacity hover:opacity-100 focus-within:opacity-100 motion-reduce:transition-none">
      {!isUser && text && (
        <Button variant="ghost" size="icon" className={ACTION_BUTTON} onClick={handleCopy} aria-label="Copy message" title="Copy">
          {copied ? <Check className="text-emerald-500" /> : <Copy />}
        </Button>
      )}
      {isUser && onEdit && canBranch && !editing && (
        <Button
          variant="ghost"
          size="icon"
          className={ACTION_BUTTON}
          onClick={() => {
            setDraft(text);
            setEditing(true);
          }}
          aria-label="Edit message"
          title="Edit (creates a branch)"
        >
          <Pencil />
        </Button>
      )}
      {!isUser && onRegenerate && canBranch && (
        <Button variant="ghost" size="icon" className={ACTION_BUTTON} onClick={onRegenerate} aria-label="Regenerate reply" title="Regenerate (creates a branch)">
          <RotateCcw />
        </Button>
      )}
      {versions && (
        <div className="ml-1 flex items-center gap-0.5 text-xs text-muted-foreground" role="group" aria-label="Message versions">
          <Button
            variant="ghost"
            size="icon"
            className="size-11 md:size-8"
            disabled={versions.index === 0}
            onClick={() => onOpenVersion(versions.members[versions.index - 1].id)}
            aria-label="Previous version"
          >
            <ChevronLeft />
          </Button>
          <span className="min-w-10 text-center tabular-nums" aria-live="polite">
            {versions.index + 1} / {versions.members.length}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="size-11 md:size-8"
            disabled={versions.index === versions.members.length - 1}
            onClick={() => onOpenVersion(versions.members[versions.index + 1].id)}
            aria-label="Next version"
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  );

  if (isUser) {
    return (
      <div className="group flex flex-col items-end gap-1">
        {editing ? (
          <div className="w-full space-y-2 rounded-3xl border bg-card p-3 shadow-sm md:max-w-[80%]">
            <VoiceTextarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setEditing(false);
              }}
              aria-label="Edit message"
              className="min-h-20 resize-none border-0 bg-transparent px-2 pr-11 text-base shadow-none focus-visible:ring-0 md:text-sm"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" className="h-11 md:h-8" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button className="h-11 md:h-8" onClick={submitEdit} disabled={!draft.trim()}>
                Save &amp; submit
              </Button>
            </div>
          </div>
        ) : (
          <div className="max-w-[90%] whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-3xl bg-muted px-4 py-2.5 text-base leading-relaxed text-foreground md:text-[15px] sm:max-w-[80%]">
            {text}
          </div>
        )}
        {!editing && actions}
      </div>
    );
  }

  return (
    <div className="group flex gap-3">
      {/* Phones give the reply the full width; the name line identifies the agent. */}
      <div className="mt-0.5 flex size-7 max-md:hidden shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Bot className="size-3.5" aria-hidden="true" />
      </div>
      {/* Prose is capped near 65 characters a line on wide screens, as the desktop template asks. */}
      <div className="min-w-0 max-w-[65ch] flex-1 space-y-3">
        <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
          {agentName}
          <span className="rounded-full border px-1.5 py-px text-[10px] font-normal">AI-generated</span>
        </p>
        {message.parts.map((part, index) => {
          if (isToolUIPart(part)) {
            const item = readItem(part);
            const canvas = item ? null : canvasChange(part);
            if (item || canvas) {
              const { label, title } = item ? itemName(item) : { label: "Canvas", title: canvas!.title };
              const Icon = !item ? FileText : item.kind === "diagram" ? Workflow : LayoutGrid;
              return (
                <Button key={`tool-${part.toolCallId}`} type="button" variant="outline" className="h-auto min-h-11 max-w-full whitespace-normal text-left md:min-h-9" onClick={() => (item ? onOpenItem(item.id) : onOpenCanvas())}>
                  <Icon aria-hidden="true" />
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    <span className="text-muted-foreground">{label}:</span> {title}
                  </span>
                </Button>
              );
            }
            if (getToolName(part) === DIAGRAM_TOOL && (part.state === "input-streaming" || part.state === "input-available")) {
              return (
                <p key={`tool-${part.toolCallId}`} role="status" className="text-xs text-muted-foreground">
                  Drawing a diagram...
                </p>
              );
            }
            // A card's input holds quiz answers, so it is never shown as raw text while it arrives.
            if ((isCardTool(getToolName(part)) || getToolName(part).startsWith(CUSTOM_CARD_PREFIX)) && (part.state === "input-streaming" || part.state === "input-available")) {
              return (
                <p key={`tool-${part.toolCallId}`} role="status" className="text-xs text-muted-foreground">
                  Preparing a card...
                </p>
              );
            }
            return (
              <ToolCallCard
                key={`tool-${part.toolCallId}`}
                part={part}
                waitingForAdmin={adminPending.includes(part.toolCallId)}
                onApproval={onApproval}
              />
            );
          }
          if (part.type !== "text" || !part.text) return null;
          // One document: the automatic card layout would collapse parts of a reply while it streams.
          return <MarkdownContent key={index} content={part.text} layout="prose" size="base" enableMath={math} className="text-base leading-relaxed md:text-[15px]" />;
        })}
        <KeyConcepts state={concepts} />
        {/* One row on phones: copy, regenerate and the two ratings. */}
        <div className="space-y-3 max-md:flex max-md:flex-wrap max-md:items-center max-md:space-y-0">
          {actions}
          {text && onRate && (
            <ReplyFeedback rating={rating} reason={reason} onRate={onRate} onRateReason={onRateReason} />
          )}
        </div>
      </div>
    </div>
  );
}
