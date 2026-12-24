// src/features/linguistic/components/ChatParts.tsx
/**
 * Shared building blocks for the linguistic chat screens (roleplay, simulator,
 * roleplay coach): the message log with polite auto-scroll, speech bubbles and
 * the typing indicator. On phones the log flows with the page (no nested
 * scroll area); from `lg` up it scrolls inside a bounded panel.
 */
"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ChatLogProps {
  /** Number of rendered items; auto-scroll fires when it grows. */
  count: number;
  pending: boolean;
  children: ReactNode;
}

export function ChatLog({ count, pending, children }: ChatLogProps) {
  const endRef = useRef<HTMLDivElement>(null);
  const previous = useRef(count);

  useEffect(() => {
    // Skip the initial render so restoring a saved chat does not jump the page.
    const grew = count > previous.current;
    previous.current = count;
    if (!grew && !pending) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = reduce ? "auto" : "smooth";
    // A long reply is read from its top. Anything short keeps the log pinned to the bottom.
    const latest = endRef.current?.previousElementSibling;
    if (!pending && latest instanceof HTMLElement && latest.offsetHeight > window.innerHeight * 0.5) {
      latest.style.scrollMarginTop = "var(--sticky-top, 5rem)";
      latest.scrollIntoView({ behavior, block: "start" });
      return;
    }
    endRef.current?.scrollIntoView({ behavior, block: "end" });
  }, [count, pending]);

  return (
    <div
      role="log"
      aria-live="polite"
      aria-label="Conversation"
      className="space-y-3 py-1 lg:max-h-[calc(100dvh-24rem)] lg:min-h-64 lg:overflow-y-auto lg:pr-2"
    >
      {children}
      <div ref={endRef} className="scroll-mb-28" />
    </div>
  );
}

export function ChatBubble({ isUser, children }: { isUser: boolean; children: ReactNode }) {
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "min-w-0 max-w-[92%] rounded-2xl px-4 py-2.5 sm:max-w-[85%]",
          isUser
            ? "rounded-br-sm bg-primary text-primary-foreground"
            : "rounded-bl-sm bg-muted text-foreground"
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function TypingBubble() {
  return (
    <div className="flex justify-start" role="status" aria-label="Replying">
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-muted px-4 py-3">
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60 motion-safe:animate-bounce"
            style={{ animationDelay: `${dot * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}
