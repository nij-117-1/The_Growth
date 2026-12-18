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
import { isToolUIPart, type UIMessage } from "ai";
import { Bot, Check, ChevronLeft, ChevronRight, Copy, Pencil, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import type { ChatThread } from "../../lib/chat-threads";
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
  /** False while the agent is busy or waiting for an approval, and for remote agents. */
  canBranch: boolean;
  /** User messages: resend the edited text as a new branch. */
  onEdit?: (text: string) => void;
  /** Replies: regenerate from the user message that prompted them. */
  onRegenerate?: () => void;
  versions?: MessageVersions | null;
  onOpenVersion: (threadId: string) => void;
}

function messageText(message: UIMessage) {
  return message.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n");
}

const ACTION_BUTTON =
  "size-11 text-muted-foreground hover:text-foreground md:size-8";

export function MessageBubble({
  message,
  agentName,
  adminPending,
  onApproval,
  canBranch,
  onEdit,
  onRegenerate,
  versions,
  onOpenVersion,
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

  const actions = (
    <div className="flex items-center gap-0.5 opacity-100 transition-opacity [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:focus-within:opacity-100 motion-reduce:transition-none">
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
          <div className="w-full max-w-[90%] space-y-2 rounded-3xl border bg-card p-3 shadow-sm sm:max-w-[80%]">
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
          <div className="max-w-[90%] whitespace-pre-wrap break-words rounded-3xl bg-muted px-4 py-2.5 text-base leading-relaxed text-foreground md:text-[15px] sm:max-w-[80%]">
            {text}
          </div>
        )}
        {!editing && actions}
      </div>
    );
  }

  return (
    <div className="group flex gap-3">
      <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Bot className="size-3.5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1 space-y-3">
        <p className="text-xs font-medium text-muted-foreground">{agentName}</p>
        {message.parts.map((part, index) => {
          if (isToolUIPart(part)) {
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
          return <MarkdownContent key={index} content={part.text} className={cn("text-base leading-relaxed md:text-[15px]")} />;
        })}
        {actions}
      </div>
    </div>
  );
}
