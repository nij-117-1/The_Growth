// src/features/practice/joke-coach/components/SaveJokeButton.tsx
/**
 * Saves one result to the user's saved jokes. Render with key={the joke text} so a regenerated
 * result starts as "Save joke" again instead of showing "Saved".
 */
"use client";

import { useState } from "react";
import { Bookmark, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { unwrapAction } from "@/lib/action-result";
import { saveJokeAction } from "../actions/saved";
import type { SaveJokeInput } from "../types";

type SaveState = "idle" | "saving" | "saved" | "error";

export function SaveJokeButton({ input, idleLabel = "Save joke" }: { input: SaveJokeInput; idleLabel?: string }) {
  const [state, setState] = useState<SaveState>("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function save() {
    setState("saving");
    setMessage(null);
    try {
      unwrapAction(await saveJokeAction(input));
      setState("saved");
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "Could not save this joke.");
    }
  }

  const label = state === "saved" ? "Saved" : state === "saving" ? "Saving…" : idleLabel;

  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant="outline"
        className="h-11 gap-1.5 sm:h-11 lg:h-8"
        onClick={save}
        disabled={state === "saving" || state === "saved"}
      >
        {state === "saved" ? (
          <Check className="h-4 w-4 text-success" aria-hidden />
        ) : (
          <Bookmark className="h-4 w-4" aria-hidden />
        )}
        {label}
      </Button>
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
    </div>
  );
}
