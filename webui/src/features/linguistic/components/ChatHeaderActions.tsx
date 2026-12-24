// src/features/linguistic/components/ChatHeaderActions.tsx
/**
 * Header controls for chat tools: a "new conversation" button that asks for a
 * second tap before discarding an existing transcript, plus the draft status.
 */
"use client";

import { useEffect, useState } from "react";
import { Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import type { PersistStatus } from "@/features/learning/explainer/hooks/usePersistedState";

const CONFIRM_WINDOW_MS = 4000;

interface ChatHeaderActionsProps {
  /** Button text, e.g. "New roleplay". */
  newLabel: string;
  status: PersistStatus;
  hasMessages: boolean;
  disabled: boolean;
  onNew: () => void;
}

export function ChatHeaderActions({ newLabel, status, hasMessages, disabled, onNew }: ChatHeaderActionsProps) {
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirming]);

  function handleNew() {
    if (hasMessages && !confirming) {
      setConfirming(true);
      return;
    }
    setConfirming(false);
    onNew();
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant={confirming ? "destructive" : "outline"}
        onClick={handleNew}
        disabled={disabled || !hasMessages}
        aria-label={confirming ? "Tap again to discard chat" : newLabel}
        title={confirming ? "Tap again to discard chat" : newLabel}
        className="size-11 gap-1.5 px-0 md:h-8 md:w-auto md:px-2.5"
      >
        <Eraser className="h-4 w-4 md:h-3.5 md:w-3.5" />
        <span className={confirming ? "max-md:sr-only" : "hidden md:inline"}>
          {confirming ? "Tap again to discard chat" : newLabel}
        </span>
      </Button>
      <DraftStatus status={status} onReset={onNew} onClear={onNew} disabled={disabled} />
    </div>
  );
}
