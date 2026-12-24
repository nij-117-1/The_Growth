// src/features/linguistic/components/ChatSurface.tsx
/**
 * Result-pane layout for chat tools: transcript (or a one-line empty state),
 * an error banner and a composer that is pinned to the bottom of the screen on
 * phones. The composer is always visible, so the empty state is also the
 * place to type the first message.
 */
"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { AlertTriangle, Loader2, Send, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";

interface ChatSurfaceProps {
  icon: LucideIcon;
  emptyTitle: string;
  emptyHint: string;
  hasMessages: boolean;
  /** Transcript node, rendered when there are messages or a turn is pending. */
  transcript: ReactNode;
  pending: boolean;
  error: string | null;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder: string;
  /** Longest message the tool accepts. */
  maxLength?: number;
}

export function ChatSurface({
  icon: Icon,
  emptyTitle,
  emptyHint,
  hasMessages,
  transcript,
  pending,
  error,
  value,
  onChange,
  onSubmit,
  placeholder,
  maxLength,
}: ChatSurfaceProps) {
  const canSubmit = value.trim().length > 0 && !pending;

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (canSubmit) onSubmit();
    }
  };

  return (
    <div className="flex min-h-[50dvh] flex-col gap-3">
      <div className="flex-1">
        {hasMessages || pending ? (
          transcript
        ) : (
          <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed px-4 py-10 text-center">
            <Icon className="h-8 w-8 text-muted-foreground/50" aria-hidden />
            <p className="text-sm font-medium">{emptyTitle}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{emptyHint}</p>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="sticky bottom-0 z-10 -mx-1 border-t border-border/60 bg-background/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="flex items-end gap-2">
          <VoiceTextarea
            wrapperClassName="flex-1 min-w-0"
            value={value}
            maxLength={maxLength}
            dir="auto"
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label="Your message"
            rows={1}
            disabled={pending}
            className="w-full max-h-40 min-h-11 resize-none bg-transparent text-base md:text-sm"
          />
          <Button
            type="button"
            onClick={onSubmit}
            disabled={!canSubmit}
            aria-label="Send message"
            className="h-11 w-11 shrink-0 p-0"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
        <p className="mt-1 hidden text-xs text-muted-foreground lg:block">
          Enter to send · Shift+Enter for a new line
        </p>
      </div>
    </div>
  );
}
