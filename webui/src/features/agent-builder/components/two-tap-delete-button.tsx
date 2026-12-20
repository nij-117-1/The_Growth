// src/features/agent-builder/components/two-tap-delete-button.tsx
/**
 * Delete with a second tap. The first tap arms the button; the second deletes.
 * An armed button disarms after a few seconds, on Escape, or when focus leaves,
 * so a stray tap never deletes anything. The label names the object.
 */
"use client";

import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const DISARM_MS = 4000;

interface TwoTapDeleteButtonProps {
  /** Name of the object, used in the accessible label, for example the agent or conversation name. */
  label: string;
  onConfirm: () => void;
  busy?: boolean;
  /** Icon-only button for list rows. Otherwise the button shows the word Delete. */
  compact?: boolean;
  className?: string;
}

export function TwoTapDeleteButton({ label, onConfirm, busy = false, compact = false, className }: TwoTapDeleteButtonProps) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), DISARM_MS);
    return () => window.clearTimeout(timer);
  }, [armed]);

  if (!armed) {
    if (compact) {
      return (
        <Button
          variant="ghost"
          size="icon"
          className={cn("size-11 shrink-0 text-muted-foreground hover:text-destructive md:size-8", className)}
          onClick={() => setArmed(true)}
          disabled={busy}
          aria-label={`Delete ${label}`}
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Button>
      );
    }
    return (
      <Button
        variant="outline"
        className={className}
        onClick={() => setArmed(true)}
        disabled={busy}
        aria-label={`Delete ${label}`}
      >
        {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Trash2 aria-hidden="true" />}
        <span>Delete</span>
      </Button>
    );
  }

  return (
    <Button
      variant="destructive"
      className={cn(compact && "h-11 shrink-0 px-2.5 text-xs md:h-8", className)}
      onClick={() => {
        setArmed(false);
        onConfirm();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setArmed(false);
      }}
      onBlur={() => setArmed(false)}
      autoFocus
      aria-label={`Confirm delete of ${label}`}
    >
      <Trash2 aria-hidden="true" />
      <span>{compact ? "Delete?" : "Confirm"}</span>
    </Button>
  );
}
