"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Delete with a second tap that names what will be removed. */
export function TwoTapDelete({ name, onDelete, disabled }: { name: string; onDelete: () => void; disabled?: boolean }) {
  const [armed, setArmed] = useState(false);
  return (
    <Button
      type="button"
      variant={armed ? "destructive" : "ghost"}
      className="h-11"
      disabled={disabled}
      onClick={() => (armed ? onDelete() : setArmed(true))}
      onBlur={() => setArmed(false)}
    >
      <Trash2 aria-hidden="true" />
      {armed ? `Tap again to delete ${name}` : "Delete"}
    </Button>
  );
}
