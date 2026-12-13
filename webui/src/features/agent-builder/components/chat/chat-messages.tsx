// src/features/agent-builder/components/chat/chat-messages.tsx
/**
 * Scrollable message list for the active conversation, with an empty state,
 * a loading state for saved history, and a thinking indicator until the agent
 * starts producing output.
 */
"use client";

import { useEffect, useRef } from "react";
import { isToolUIPart, type UIMessage } from "ai";
import { Bot, Loader2, Sparkles } from "lucide-react";
import { MessageBubble } from "./message-bubble";

interface ChatMessagesProps {
  messages: UIMessage[];
  status: "submitted" | "streaming" | "ready" | "error";
  loadingHistory: boolean;
  agentName: string;
  adminPending: string[];
  onApproval: (approvalId: string, approved: boolean) => void;
}

export function ChatMessages({
  messages,
  status,
  loadingHistory,
  agentName,
  adminPending,
  onApproval,
}: ChatMessagesProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const last = messages.at(-1);
  const lastHasOutput =
    last?.role === "assistant" && last.parts.some((part) => (part.type === "text" && part.text) || isToolUIPart(part));
  const thinking = status === "submitted" || (status === "streaming" && !lastHasOutput);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  return (
    <div className="flex-1 overflow-y-auto overscroll-y-contain bg-muted/40 px-3 py-5 sm:px-6">
      <div className="w-full space-y-5">
        {loadingHistory && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Loading conversation...
          </div>
        )}

        {!loadingHistory && messages.length === 0 && (
          <div className="flex min-h-[18rem] flex-col items-center justify-center px-4 text-center">
            <div className="relative mb-5">
              <div className="absolute inset-0 rounded-2xl bg-primary/20 blur-xl" />
              <div className="relative flex size-14 items-center justify-center rounded-2xl border bg-background text-primary shadow-sm">
                <Bot className="size-6" aria-hidden="true" />
              </div>
              <Sparkles className="absolute -right-2 -top-2 size-4 text-blue-500" aria-hidden="true" />
            </div>
            <h3 className="font-heading text-base font-semibold">Start a new conversation</h3>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Ask a question, request an analysis, or give {agentName} a task to begin.
            </p>
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            agentName={agentName}
            adminPending={adminPending}
            onApproval={onApproval}
          />
        ))}

        {thinking && (
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border bg-background text-primary shadow-xs">
              <Bot className="size-3.5" aria-hidden="true" />
            </div>
            <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border bg-card px-4 py-3 text-sm text-muted-foreground shadow-xs">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Thinking...</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
