"use client";

import { Button } from "@/components/ui/button";
import { useTwoTap } from "../../practice/practice-log/components/useTwoTap";

/** Deletes on the second tap. The confirm text names what will go. */
export function TwoTap({ text, confirm, disabled, onConfirm }: { text: string; confirm: string; disabled?: boolean; onConfirm: () => void }) {
  const { armed, arm, disarm } = useTwoTap();
  return (
    <Button
      type="button"
      variant={armed ? "destructive" : "ghost"}
      className="h-auto min-h-11 whitespace-normal sm:h-auto"
      disabled={disabled}
      onBlur={disarm}
      onClick={() => {
        if (!armed) return arm();
        disarm();
        onConfirm();
      }}
    >
      <span aria-live="polite">{armed ? confirm : text}</span>
    </Button>
  );
}
