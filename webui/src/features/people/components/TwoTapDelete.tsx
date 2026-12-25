"use client";

/** Delete with a second tap to confirm. */
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function TwoTapDelete({ what, disabled, onDelete }: { what: string; disabled?: boolean; onDelete: () => void }) {
  const [armed, setArmed] = useState(false);
  return (
    <Button
      type="button"
      variant={armed ? "destructive" : "ghost"}
      className="h-11"
      disabled={disabled}
      onBlur={() => setArmed(false)}
      onClick={() => (armed ? onDelete() : setArmed(true))}
    >
      {armed ? "Tap again to delete" : "Delete"}
      <span className="sr-only"> {what}</span>
    </Button>
  );
}
