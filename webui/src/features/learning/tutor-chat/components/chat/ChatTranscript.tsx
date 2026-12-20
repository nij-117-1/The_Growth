// src/features/learning/tutor-chat/components/chat/ChatTranscript.tsx
/**
 * Scrollable message list for the Tutor Chat. User messages are right-aligned
 * bubbles; assistant messages render their markdown through the shared
 * MarkdownContent component inside a left bubble. Concept breakdowns are shown
 * only in the right-hand BreakdownPanel, never inline. Auto-scrolls to the
 * latest message.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ChevronDown, Pencil, RotateCw, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "../../types";

/** Distance from the bottom (px) that still counts as "reading the latest message". */
const BOTTOM_THRESHOLD_PX = 48;

function getViewport(frame: HTMLElement | null): HTMLElement | null {
  return frame?.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? null;
}

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

interface ChatTranscriptProps {
  messages: ChatMessage[];
  /** The question currently being answered; shown until the reply is saved. */
  pendingUserInput: string | null;
  isPending: boolean;
  /** Edit-and-resend and regenerate are offered on the last exchange only. */
  onEditLast: () => void;
  onRegenerate: () => void;
  isEditing: boolean;
}

export function ChatTranscript({
  messages,
  pendingUserInput,
  isPending,
  onEditLast,
  onRegenerate,
  isEditing,
}: ChatTranscriptProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  // Auto-scroll only while the reader is at the newest message. Scrolled-up readers
  // keep their place and get a "Jump to latest" control instead.
  const stickToBottomRef = useRef(true);
  const prevPendingRef = useRef(isPending);
  const [showJump, setShowJump] = useState(false);
  // Short status for screen readers. Reply text is not announced token by token.
  const [announce, setAnnounce] = useState({ text: "", wasPending: isPending });
  if (announce.wasPending !== isPending) {
    setAnnounce({
      text: isPending ? "The tutor is replying." : "Reply finished.",
      wasPending: isPending,
    });
  }

  useEffect(() => {
    const viewport = getViewport(frameRef.current);
    if (!viewport) return;
    const onScroll = () => {
      const distance = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
      const atBottom = distance < BOTTOM_THRESHOLD_PX;
      stickToBottomRef.current = atBottom;
      setShowJump(!atBottom);
    };
    viewport.addEventListener("scroll", onScroll, { passive: true });
    return () => viewport.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const viewport = getViewport(frameRef.current);
    if (!viewport) return;
    // Sending a question always brings the reader to the newest message.
    const justSent = isPending && !prevPendingRef.current;
    prevPendingRef.current = isPending;
    if (justSent) stickToBottomRef.current = true;
    if (!stickToBottomRef.current) return;
    viewport.scrollTo({ top: viewport.scrollHeight, behavior: scrollBehavior() });
  }, [messages, isPending, pendingUserInput]);

  const jumpToLatest = () => {
    const viewport = getViewport(frameRef.current);
    if (!viewport) return;
    stickToBottomRef.current = true;
    setShowJump(false);
    viewport.scrollTo({ top: viewport.scrollHeight, behavior: scrollBehavior() });
  };

  let lastUserIndex = -1;
  let lastAssistantIndex = -1;
  messages.forEach((message, index) => {
    if (message.role === "user") lastUserIndex = index;
    if (message.role === "assistant") lastAssistantIndex = index;
  });
  // The last reply can only be regenerated when it answers the last question.
  const canRegenerate = lastAssistantIndex > lastUserIndex && lastUserIndex >= 0;

  return (
    <div ref={frameRef} className="relative">
    <p role="status" className="sr-only">
      {announce.text}
    </p>
    <ScrollArea className="h-[min(26rem,calc(100dvh-22rem))] min-h-64 lg:h-[32rem]">
      <div className="space-y-4 p-4">
        {messages.length === 0 && (
          <div className="flex h-40 flex-col items-center justify-center gap-2 text-center">
            <Sparkles className="h-6 w-6 text-muted-foreground/60" />
            <p className="max-w-sm text-sm text-muted-foreground">
              Ask your first question to start the conversation.
            </p>
          </div>
        )}

        {messages.map((message, index) => {
          const isUser = message.role === "user";
          const isLastUser = index === lastUserIndex;
          const isLastAssistant = canRegenerate && index === lastAssistantIndex;
          return (
            <div
              key={index}
              className={cn("flex flex-col gap-1", isUser ? "items-end" : "items-start")}
            >
              <div
                className={cn(
                  "max-w-[92%] rounded-2xl sm:max-w-[85%] px-4 py-3",
                  isUser
                    ? "rounded-br-sm bg-primary text-primary-foreground"
                    : "rounded-bl-sm bg-muted text-foreground"
                )}
              >
                {isUser ? (
                  <>
                    <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
                    {message.edited && (
                      <p className="mt-1 text-xs opacity-80">(edited)</p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="mb-1 text-xs font-medium text-muted-foreground">
                      AI tutor (AI-generated)
                    </p>
                    <MarkdownContent
                      content={message.content}
                      enableMath
                      className="max-w-none text-foreground"
                    />
                  </>
                )}
              </div>

              {isLastUser && !isPending && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-11 gap-1.5 text-xs sm:h-7"
                  onClick={onEditLast}
                  disabled={isEditing}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {isEditing ? "Editing last question" : "Edit & resend"}
                </Button>
              )}
              {isLastAssistant && !isPending && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-11 gap-1.5 text-xs sm:h-7"
                  onClick={onRegenerate}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Regenerate reply
                </Button>
              )}
            </div>
          );
        })}

        {isPending && pendingUserInput && (
          <div className="flex justify-end">
            <div className="max-w-[92%] rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-primary-foreground opacity-70 sm:max-w-[85%]">
              <p className="whitespace-pre-wrap break-words text-sm">{pendingUserInput}</p>
            </div>
          </div>
        )}

        {isPending && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-muted px-4 py-3">
              <span className="sr-only">The tutor is replying</span>
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  aria-hidden="true"
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/60"
                  style={{ animationDelay: `${dot * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        )}

      </div>
    </ScrollArea>
    {showJump && (
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
        <Button
          variant="outline"
          size="sm"
          className="pointer-events-auto h-11 gap-1.5 rounded-full bg-card shadow-md sm:h-8"
          onClick={jumpToLatest}
        >
          <ChevronDown className="h-3.5 w-3.5" />
          Jump to latest
        </Button>
      </div>
    )}
    </div>
  );
}
