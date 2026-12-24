// src/features/linguistic/components/ChatSurface.tsx
/**
 * Result-pane layout for chat tools: transcript (or a one-line empty state),
 * an error banner and a composer that is pinned to the bottom of the screen on
 * phones. The composer is always visible, so the empty state is also the
 * place to type the first message. With `fill`, the surface takes its parent's height: the
 * transcript scrolls and the composer stays at the bottom.
 */
"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { AlertTriangle, Loader2, Send, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";
import { cn } from "@/lib/utils";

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
  /** Fill the parent's height and scroll the transcript inside it (phone chat screens). */
  fill?: boolean;
  /** Content above the transcript, inside the scrolling area when `fill` is set. */
  intro?: ReactNode;
}

/** Opens a restored chat at its latest line. */
function scrollToLatest(element: HTMLDivElement | null) {
  if (element) element.scrollTop = element.scrollHeight;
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
  fill = false,
  intro,
}: ChatSurfaceProps) {
  const canSubmit = value.trim().length > 0 && !pending;

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (canSubmit) onSubmit();
    }
  };

  return (
    <div className={cn("flex flex-col", fill ? "h-full min-h-0 gap-2" : "min-h-[50dvh] gap-3")}>
      <div
        ref={fill && hasMessages ? scrollToLatest : undefined}
        className={cn("flex-1", fill && "min-h-0 space-y-3 overflow-y-auto overscroll-contain px-4 py-3 [--sticky-top:0.5rem]")}
      >
        {intro}
        {hasMessages || pending ? (
          transcript
        ) : (
          <div className={cn(
              "flex flex-col items-center gap-1.5 rounded-xl border border-dashed px-4 text-center",
              fill ? "py-6" : "py-10"
            )}>
            <Icon className="h-8 w-8 text-muted-foreground/50" aria-hidden />
            <p className="text-sm font-medium">{emptyTitle}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{emptyHint}</p>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className={cn(
            "flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive",
            fill && "mx-3 max-h-[25dvh] overflow-y-auto"
          )}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div
        className={cn(
          "border-t border-border/60 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2",
          fill
            ? "shrink-0 bg-background px-3"
            : "sticky bottom-0 z-10 -mx-1 bg-background/95 px-1 backdrop-blur supports-[backdrop-filter]:bg-background/80"
        )}
      >
        <div className="flex items-end gap-2">
          <VoiceTextarea
            wrapperClassName="flex-1 min-w-0 max-md:[&>button]:bottom-0 max-md:[&>button]:right-0"
            enterKeyHint="send"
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
