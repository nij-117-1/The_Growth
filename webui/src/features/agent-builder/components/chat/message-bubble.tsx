// src/features/agent-builder/components/chat/message-bubble.tsx
/**
 * One chat message. Parts render in the order the agent produced them, so a
 * reply shows each tool call first, then the final text. User messages are plain text.
 */
"use client";

import { useState } from "react";
import { isToolUIPart, type UIMessage } from "ai";
import { Bot, Check, Copy, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ToolCallCard } from "./tool-call-card";

interface MessageBubbleProps {
  message: UIMessage;
  agentName: string;
  adminPending: readonly string[];
  onApproval: (approvalId: string, approved: boolean) => void;
}

export function MessageBubble({ message, agentName, adminPending, onApproval }: MessageBubbleProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const text = message.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n");
  const hasContent = message.parts.some((part) => (part.type === "text" && part.text) || isToolUIPart(part));
  if (!hasContent) return null;

  async function handleCopy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className={cn("group flex items-start gap-2.5", isUser && "flex-row-reverse")}>
      <div
        className={cn(
          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg",
          isUser ? "bg-primary text-primary-foreground" : "border bg-background text-primary shadow-xs",
        )}
      >
        {isUser ? <User className="size-3.5" aria-hidden="true" /> : <Bot className="size-3.5" aria-hidden="true" />}
      </div>
      <div
        className={cn(
          "min-w-0 rounded-2xl px-4 py-3",
          isUser
            ? "max-w-[min(80%,48rem)] rounded-tr-md border border-primary/20 bg-accent text-accent-foreground"
            : "flex-1 space-y-3 rounded-tl-md border bg-card text-card-foreground shadow-xs",
        )}
      >
        <p
          className={cn(
            "mb-1.5 text-[11px] font-semibold",
            isUser ? "text-accent-foreground/80" : "text-muted-foreground",
          )}
        >
          {isUser ? "You" : agentName}
        </p>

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
          return isUser ? (
            <div key={index} className="whitespace-pre-wrap break-words text-sm leading-relaxed">
              {part.text}
            </div>
          ) : (
            <MarkdownContent key={index} content={part.text} className="text-sm leading-relaxed" />
          );
        })}
      </div>
      {!isUser && text && (
        <button
          type="button"
          onClick={handleCopy}
          className="mt-1 rounded-lg p-2 text-muted-foreground opacity-60 transition-all hover:bg-accent hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover:opacity-100"
          title="Copy message"
          aria-label="Copy assistant message"
        >
          {copied ? <Check className="size-3.5 text-green-500" /> : <Copy className="size-3.5" />}
        </button>
      )}
    </div>
  );
}
