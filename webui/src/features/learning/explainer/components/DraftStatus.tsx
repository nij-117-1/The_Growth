// src/features/learning/explainer/components/DraftStatus.tsx
/**
 * Shows the localStorage save status for a tool draft and exposes
 * "Reset to defaults" and "Clear draft" controls so users always know their
 * inputs are being saved locally. Clearing needs a second tap within a few
 * seconds, so a stray tap on a phone can't wipe the draft.
 */
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AlertTriangle, Check, Loader2, RotateCcw, Trash2 } from "lucide-react";
import type { PersistStatus } from "../hooks/usePersistedState";
import { useSessions } from "@/features/sessions/components/tool-sessions";

const CONFIRM_WINDOW_MS = 4000;

interface DraftStatusProps {
  status: PersistStatus;
  onReset: () => void;
  onClear: () => void;
  disabled?: boolean;
}

function SaveLabel({ status }: { status: PersistStatus }) {
  const sessions = useSessions();
  const inSession = sessions !== null && !sessions.offline;
  const failed = sessions?.saveState === "error";
  const saving = status === "saving" || sessions?.saveState === "saving";

  if (failed) {
    return (
      <span role="alert" className="flex items-center gap-1.5 text-xs text-destructive" title={sessions?.saveError ?? undefined}>
        <AlertTriangle className="h-3.5 w-3.5" /> Not saved. Retrying
      </span>
    );
  }
  if (saving) {
    return (
      <span role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…
      </span>
    );
  }
  if (status === "saved") {
    return (
      <span role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Check className="h-3.5 w-3.5 text-emerald-500" />
        {inSession ? "Saved to your account" : sessions ? "Saved on this device only" : "Draft saved locally"}
      </span>
    );
  }
  return <span className="text-xs text-muted-foreground">{inSession ? "Session draft" : "Local draft"}</span>;
}

export function DraftStatus({ status, onReset, onClear, disabled }: DraftStatusProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);

  useEffect(() => {
    if (!confirmingClear) return;
    const timer = setTimeout(() => setConfirmingClear(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirmingClear]);

  function handleClearClick() {
    if (confirmingClear) {
      setConfirmingClear(false);
      onClear();
      return;
    }
    setConfirmingClear(true);
  }

  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5">
      <SaveLabel status={status} />

      <span aria-hidden className="mx-0.5 h-3 w-px bg-border" />

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="max-sm:size-11"
            disabled={disabled}
            onClick={onReset}
            aria-label="Reset form to defaults"
          >
            <RotateCcw />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">Reset to defaults</TooltipContent>
      </Tooltip>

      {confirmingClear ? (
        <Button
          type="button"
          variant="destructive"
          size="sm"
          className="h-8 max-sm:h-11"
          disabled={disabled}
          onClick={handleClearClick}
          aria-label="Confirm clearing the saved draft"
        >
          <Trash2 />
          Confirm clear
        </Button>
      ) : (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="max-sm:size-11"
              disabled={disabled}
              onClick={handleClearClick}
              aria-label="Clear saved draft"
            >
              <Trash2 />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">Clear saved draft</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
