// src/features/agent-builder/components/chat/chat-input.tsx
/**
 * Message box with send and stop buttons. Enter sends, Shift+Enter adds a line.
 */
"use client";

import { useState } from "react";
import { Send, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface ChatInputProps {
  onSend: (message: string) => void;
  busy: boolean;
  loadingHistory: boolean;
  onStop: () => void;
}

export function ChatInput({ onSend, busy, loadingHistory, onStop }: ChatInputProps) {
  const [input, setInput] = useState("");
  const disabled = loadingHistory;

  function handleSend() {
    const text = input.trim();
    if (!text || busy || disabled) return;
    onSend(text);
    setInput("");
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="shrink-0 border-t bg-background/95 px-3 py-3 sm:px-6 sm:py-4">
      <div className="rounded-2xl border bg-background p-2 shadow-sm transition-shadow focus-within:border-primary/40 focus-within:shadow-md">
        <Textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask your agent anything..."
          aria-label="Message"
          disabled={disabled}
          className="min-h-12 max-h-32 resize-none border-0 bg-transparent px-2 py-2 shadow-none focus-visible:ring-0"
          rows={1}
        />
        <div className="flex items-center justify-end pl-2">
          {busy ? (
            <Button size="icon" className="size-10 rounded-xl" onClick={onStop} aria-label="Stop generating">
              <Square className="fill-current" />
            </Button>
          ) : (
            <Button
              size="icon"
              className="size-10 rounded-xl"
              onClick={handleSend}
              disabled={disabled || !input.trim()}
              aria-label="Send message"
            >
              <Send />
            </Button>
          )}
        </div>
      </div>
      <p className="mt-1.5 text-center text-[10px] text-muted-foreground">
        Enter to send · Shift + Enter for a new line
      </p>
    </div>
  );
}
