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
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant={confirming ? "destructive" : "outline"}
        onClick={handleNew}
        disabled={disabled || !hasMessages}
        className="h-11 gap-1.5 sm:h-8"
      >
        <Eraser className="h-3.5 w-3.5" />
        {confirming ? "Tap again to discard chat" : newLabel}
      </Button>
      <DraftStatus status={status} onReset={onNew} onClear={onNew} disabled={disabled} />
    </div>
  );
}
