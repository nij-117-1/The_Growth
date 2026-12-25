"use client";
/** Two-tap destructive button: the second label names what will be removed. */
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";

export function ConfirmButton({ label, confirm, action }: { label: string; confirm: string; action: () => Promise<{ ok: boolean }> }) {
  const [armed, setArmed] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        className="h-11"
        disabled={pending}
        onBlur={() => setArmed(false)}
        onClick={() => {
          if (!armed) return setArmed(true);
          setArmed(false);
          startTransition(async () => {
            const result = await action().catch(() => ({ ok: false }));
            setFailed(!result.ok);
          });
        }}
      >
        {armed ? confirm : label}
      </Button>
      {failed && <span role="alert" className="text-sm text-destructive">That did not work. Try again.</span>}
    </span>
  );
}
