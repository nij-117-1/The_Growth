"use client";

// src/features/tools/chatbot/components/MessageBubble.tsx
/** One message. Assistant replies render as Markdown and can be copied, read aloud, or redone. */
import { useEffect, useState } from "react";
import { Check, Copy, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ListenButton } from "@/features/voice";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "../types";

interface Props {
  message: ChatMessage;
  avatar: string;
  isLast: boolean;
  busy: boolean;
  /** Set when the chat is saved, so the last reply can be written again. */
  onRegenerate?: () => void;
}

export function MessageBubble({ message, avatar, isLast, busy, onRegenerate }: Props) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";
  const failed = message.status === "error";

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
    } catch {
      toast.error("Could not copy. Select the text instead.");
    }
  };

  if (isUser) {
    return (
      <div data-last={isLast || undefined} className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground">
          <span className="sr-only">You: </span>
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  const again = isLast && onRegenerate && (
    <Button type="button" variant={failed ? "outline" : "ghost"} size="sm" className="h-11 gap-1.5 sm:h-11 lg:h-8" onClick={onRegenerate} disabled={busy}>
      <RotateCcw className="size-4" /> {failed ? "Try again" : "Regenerate"}
    </Button>
  );

  return (
    <div data-last={isLast || undefined} className="flex gap-2">
      <span className="mt-1 hidden size-7 shrink-0 items-center justify-center rounded-full bg-muted text-sm sm:flex" aria-hidden>
        {avatar}
      </span>
      <div className={cn("min-w-0 max-w-full rounded-2xl rounded-bl-sm border bg-card px-3 py-2 text-sm sm:max-w-[85%]", failed && "border-destructive/50")}>
        <span className="sr-only">Reply: </span>
        {failed ? (
          <div className="space-y-2">
            <p className="break-words text-destructive">No reply. {message.error ?? "The reply failed."}</p>
            {again}
          </div>
        ) : (
          <>
            <MarkdownContent content={message.content} layout="prose" size="compact" listen={false} className="max-w-none break-words" />
            <div className="mt-1 flex flex-wrap items-center gap-1 text-muted-foreground">
              <Button type="button" variant="ghost" size="sm" className="h-11 gap-1.5 sm:h-11 lg:h-8" onClick={copy} aria-label="Copy reply">
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                <span className="text-xs" role="status">{copied ? "Copied" : "Copy"}</span>
              </Button>
              <ListenButton text={message.content} label="reply" className="h-11 sm:h-11 lg:h-8" />
              {again}
              <span className="ml-auto pl-2 text-xs">AI-generated</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
