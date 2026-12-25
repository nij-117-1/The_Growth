"use client";

import { useEffect, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "../../types";

const CONFIRM_MS = 5000;
const FAILED = "That could not be deleted. Please try again.";

/** Two taps: the first names what will go, the second deletes it. */
export function ConfirmDelete({ what, label = "Delete", action }: { what: string; label?: string; action: () => Promise<ActionResult<null>> }) {
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [armed]);

  function press() {
    if (!armed) {
      setArmed(true);
      return;
    }
    setArmed(false);
    setError("");
    start(async () => {
      const result = await action().catch(() => ({ ok: false as const, error: FAILED }));
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <span className="inline-flex max-w-full flex-col items-start gap-1">
      <Button
        type="button"
        variant={armed ? "destructive" : "ghost"}
        className="h-auto min-h-11 max-w-full py-2 text-left whitespace-normal"
        disabled={pending}
        onClick={press}
        onBlur={() => setArmed(false)}
        aria-label={armed ? undefined : `${label} ${what}`}
      >
        <Trash2 aria-hidden="true" />
        {pending ? "Deleting…" : armed ? `Tap again to delete ${what}` : label}
      </Button>
      {error && (
        <span role="alert" className="text-sm text-destructive">
          {error}
        </span>
      )}
    </span>
  );
}
