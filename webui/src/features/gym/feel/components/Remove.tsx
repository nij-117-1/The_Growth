"use client";

/** Two-tap delete that names what goes. */
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Remove({ what, disabled, onConfirm }: { what: string; disabled?: boolean; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  return (
    <Button type="button" variant={armed ? "destructive" : "ghost"} className="h-11 sm:h-9" disabled={disabled} onBlur={() => setArmed(false)}
      onClick={() => (armed ? onConfirm() : setArmed(true))}>
      <Trash2 aria-hidden="true" />
      {armed ? `Tap again to delete ${what}` : "Delete"}
    </Button>
  );
}
