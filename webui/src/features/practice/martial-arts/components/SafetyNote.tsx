/** Safety line, shown until the learner dismisses it once on this device. */
"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

const KEY = "martial-arts.safety.v1";

function seen(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

const subscribe = () => () => {};

export function SafetyNote() {
  const stored = useSyncExternalStore(subscribe, seen, () => true);
  const [dismissed, setDismissed] = useState(false);
  if (stored || dismissed) return null;
  return (
    <div role="note" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-sm">
      <p>Clear your space, warm up, and stop if it hurts. This app cannot see you train.</p>
      <Button
        type="button"
        variant="outline"
        className="h-11 sm:h-8"
        onClick={() => {
          try {
            localStorage.setItem(KEY, "1");
          } catch {
            // Storage blocked: the note returns on the next visit.
          }
          setDismissed(true);
        }}
      >
        Got it
      </Button>
    </div>
  );
}
