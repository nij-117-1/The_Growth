// src/features/practice/components/chat/ChatTranscript.tsx
/**
 * Scrollable message list shared by the practice chat-style apps. User messages
 * are right-aligned bubbles; assistant messages render markdown on the left.
 * Scrolls its own box only, never the page. A new reply is shown from its first
 * line, so a long one reads from the top.
 */
"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PracticeChatMessage } from "./types";

interface ChatTranscriptProps {
  messages: PracticeChatMessage[];
  isPending: boolean;
  emptyDescription?: string;
  className?: string;
  /** Shown above and below the messages, inside the same scroll. */
  header?: ReactNode;
  footer?: ReactNode;
  /** Draws a message itself, in place of the default bubble. */
  renderMessage?: (message: PracticeChatMessage, index: number) => ReactNode;
  /** Applied to the header, messages and footer, e.g. to centre a column in a wide scroll. */
  contentClassName?: string;
}

export function ChatTranscript({
  messages,
  isPending,
  emptyDescription = "Start the session and your conversation will appear here.",
  className,
  header,
  footer,
  renderMessage,
  contentClassName,
}: ChatTranscriptProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const viewport = endRef.current?.closest<HTMLElement>('[data-slot="scroll-area-viewport"]');
    if (!viewport) return;
    const last = messages[messages.length - 1];
    const reply = !isPending && last?.role === "assistant"
      ? viewport.querySelector<HTMLElement>("[data-last-message]")
      : null;
    const top = reply
      ? viewport.scrollTop + reply.getBoundingClientRect().top - viewport.getBoundingClientRect().top - 8
      : viewport.scrollHeight;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    viewport.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
  }, [messages, isPending]);

  return (
    <ScrollArea className={cn(
      "h-[min(60dvh,28rem)] min-h-64",
      // Radix wraps the content in a table, which lets wide code or tables widen it past a phone screen.
      "max-lg:[&_[data-slot=scroll-area-viewport]>div]:block!",
      className
    )}>
      {header && <div className={contentClassName}>{header}</div>}
      <div role="log" aria-live="polite" aria-label="Conversation" className={cn("space-y-3 p-3 sm:space-y-4 sm:p-4", contentClassName)}>
        {messages.length === 0 && (
          <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border p-4 text-center">
            <span className="flex size-10 items-center justify-center rounded-full bg-muted">
              <MessageSquare className="size-5 text-muted-foreground" aria-hidden />
            </span>
            <p className="max-w-sm text-sm text-muted-foreground">{emptyDescription}</p>
          </div>
        )}

        {messages.map((message, index) => {
          if (renderMessage) {
            return (
              <div key={index} data-last-message={index === messages.length - 1 || undefined}>
                {renderMessage(message, index)}
              </div>
            );
          }
          const isUser = message.role === "user";
          return (
            <div key={index} data-last-message={index === messages.length - 1 || undefined} className={cn("flex", isUser ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "min-w-0 max-w-[92%] rounded-2xl px-3.5 py-2.5 sm:max-w-[85%] sm:px-4 sm:py-3",
                  isUser
                    ? "rounded-br-sm bg-primary text-primary-foreground"
                    : "rounded-bl-sm bg-muted text-foreground"
                )}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap break-words text-base sm:text-sm">{message.content}</p>
                ) : (
                  <div className="min-w-0">
                    <MarkdownContent
                      content={message.content}
                      size="compact"
                      className="max-w-none text-foreground"
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isPending && (
          <div className="flex justify-start" role="status" aria-label="Waiting for a reply">
            <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-muted px-4 py-3">
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="h-1.5 w-1.5 animate-bounce rounded-full motion-reduce:animate-none bg-muted-foreground/60"
                  style={{ animationDelay: `${dot * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        )}

      </div>
      {footer && <div className={contentClassName}>{footer}</div>}
      <div ref={endRef} />
    </ScrollArea>
  );
}
