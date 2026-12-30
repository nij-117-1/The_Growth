// src/features/agent-builder/components/chat/chat-input.tsx
/**
 * Message composer: a centred pill with the send or stop button inside it. On a
 * fine pointer, Enter sends and Shift+Enter adds a line. On touch screens Enter
 * adds a line, so the send button is the way to send.
 */
"use client";

import { useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowUp, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";
import { isNoModel } from "./chat-model";

interface ChatInputProps {
  onSend: (message: string) => void;
  busy: boolean;
  loadingHistory: boolean;
  onStop: () => void;
  /** Model that answers. Named in the note so the user knows where messages go. */
  modelLabel?: string;
  /** Where an unsent message is kept, so it survives a reload or switching chats. */
  draftKey: string;
}

/** Storage can be blocked; the draft then lives in memory only. */
function readDraft(key: string) {
  try {
    return typeof window === "undefined" ? "" : (sessionStorage.getItem(key) ?? "");
  } catch {
    return "";
  }
}

function hasFinePointer() {
  return typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;
}

export function ChatInput({ onSend, busy, loadingHistory, onStop, modelLabel, draftKey }: ChatInputProps) {
  const [input, setValue] = useState(() => readDraft(draftKey));
  function setInput(value: string) {
    setValue(value);
    try {
      if (value) sessionStorage.setItem(draftKey, value);
      else sessionStorage.removeItem(draftKey);
    } catch {
      // Blocked storage.
    }
  }
  const disabled = loadingHistory;
  // With no model there is nothing to answer the message. The draft stays in the box.
  const noModel = isNoModel(modelLabel);

  function handleSend() {
    const text = input.trim();
    if (!text || busy || disabled || noModel) return;
    onSend(text);
    setInput("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && hasFinePointer()) {
      event.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="shrink-0 border-t border-transparent bg-background px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 sm:px-6 md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex w-full max-w-3xl items-end gap-2 rounded-3xl border bg-card p-1.5 md:p-2 shadow-sm transition-shadow focus-within:border-primary/40 focus-within:shadow-md">
        <VoiceTextarea
          wrapperClassName="flex-1 min-w-0"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={noModel ? "Set a model to start chatting" : "Message your agent"}
          aria-label="Message"
          enterKeyHint="send"
          disabled={disabled}
          className="w-full max-h-40 min-h-11 resize-none border-0 bg-transparent px-3 pr-11 py-2.5 text-base leading-relaxed md:text-[15px] shadow-none focus-visible:ring-0 max-md:dark:bg-transparent max-md:dark:disabled:bg-transparent"
          rows={1}
        />
        {busy ? (
          <Button size="icon" className="size-11 shrink-0 rounded-full" onClick={onStop} aria-label="Stop generating">
            <Square className="fill-current" />
          </Button>
        ) : (
          <Button
            size="icon"
            className="size-11 shrink-0 rounded-full"
            onClick={handleSend}
            disabled={disabled || noModel || !input.trim()}
            aria-label="Send message"
          >
            <ArrowUp />
          </Button>
        )}
      </div>
      {/* Shown on every screen: where messages go, and what editing or regenerating does. */}
      {noModel ? (
        <p role="status" className="mx-auto mt-1.5 max-w-3xl px-2 text-center text-xs text-muted-foreground">
          No model is set, so messages cannot be answered yet.{" "}
          <Link href="/settings/ai" className="inline-flex min-h-6 items-center font-medium text-primary underline-offset-4 hover:underline max-md:min-h-11">
            Set one in AI settings
          </Link>
          . Your draft is kept.
        </p>
      ) : (
        <p className="mx-auto mt-1.5 max-w-3xl px-2 text-center text-xs text-muted-foreground">
          {modelLabel && <>Sent to {modelLabel}. </>}
          <span className="md:hidden">Edits and retries make a branch.</span>
          <span className="hidden md:inline">Editing or regenerating a reply creates a branch; the original stays.</span>
          <span className="hidden [@media(pointer:fine)]:inline"> Enter to send · Shift + Enter for a new line.</span>
        </p>
      )}
    </div>
  );
}
