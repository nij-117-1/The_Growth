// src/features/learning/tutor-chat/components/chat/ChatComposer.tsx
/**
 * Bottom composer for the Tutor Chat: an autosizing textarea with a send
 * button. Enter submits, Shift+Enter inserts a newline. Disabled while a turn
 * is pending or the input is empty.
 */
"use client";

import type { KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";
import { Loader2, Send } from "lucide-react";
import { MAX_QUESTION_LENGTH } from "../../types";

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
  placeholder = "Ask a follow-up question…",
}: ChatComposerProps) {
  const canSubmit = value.trim().length > 0 && !isPending;

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (canSubmit) onSubmit();
    }
  };

  return (
    <div className="sticky bottom-0 z-10 flex items-end gap-2 rounded-b-xl border-t bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:rounded-none">
      <VoiceTextarea
        value={value}
        wrapperClassName="min-w-0 flex-1"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        rows={1}
        maxLength={MAX_QUESTION_LENGTH}
        enterKeyHint="send"
        readOnly={isPending}
        aria-label="Message to tutor"
        className="max-h-40 min-h-11 resize-none bg-transparent"
      />
      <Button
        type="button"
        size="icon"
        className="size-11 shrink-0 md:size-8"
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
