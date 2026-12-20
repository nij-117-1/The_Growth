"use client";

// src/features/tools/chatbot/components/MessageBubble.tsx
/** One message. Assistant replies render as Markdown and can be read aloud. */
import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { speakText } from "@/features/tools/text-to-speech/lib/browser-speech";
import type { ChatMessage } from "../types";
import { toast } from "sonner";

export function MessageBubble({ message, avatar }: { message: ChatMessage; avatar: string }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-2 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-sm" aria-hidden>
          {avatar}
        </span>
      )}
      <div
        className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
          isUser ? "bg-primary text-primary-foreground" : "border bg-card"
        } ${message.status === "error" ? "border-destructive/50" : ""}`}
      >
        {message.status === "error" ? (
          <p className="text-destructive">{message.error ?? "The reply failed. Try again."}</p>
        ) : isUser ? (
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        ) : (
          <MarkdownContent content={message.content} className="max-w-none" />
        )}
        {!isUser && message.status === "done" && (
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">AI-generated</span>
            <Button
              variant="ghost"
              size="icon"
              className="size-11 sm:size-8"
              aria-label="Read aloud"
              onClick={() => speakText(message.content, { onError: (text) => toast.error(text) })}
            >
              <Volume2 className="size-3.5" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
