// src/features/practice/components/chat/ChatComposer.tsx
/**
 * Bottom composer for practice chat-style apps: an autosizing textarea with a
 * send button. Enter submits, Shift+Enter inserts a newline; sticks to the bottom of its card
 * so it stays reachable on phones. Disabled while a
 * turn is pending or the input is empty.
 */
"use client";

import type { KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";
import { Loader2, Send } from "lucide-react";

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isPending: boolean;
  placeholder?: string;
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  isPending,
  placeholder = "Type your response…",
}: ChatComposerProps) {
  const canSubmit = value.trim().length > 0 && !isPending;

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (canSubmit) onSubmit();
    }
  };

  return (
    <div className="sticky bottom-0 z-10 flex items-end gap-2 border-t bg-card p-3 max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <VoiceTextarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        rows={1}
        disabled={isPending}
        aria-label={placeholder}
        wrapperClassName="flex-1"
        className="min-h-16 max-h-40 w-full resize-none bg-transparent md:text-base lg:text-sm"
      />
      <Button
        type="button"
        size="icon"
        className="size-11 lg:size-8"
        onClick={onSubmit}
        disabled={!canSubmit}
        aria-label="Send message"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}
