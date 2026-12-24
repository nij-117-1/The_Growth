// src/features/learning/memory-revision/components/SaveSetButton.tsx
/**
 * Saves the current Memory Helper result for later revision. Once saved, the
 * button links to the revision page. The saved id is owned by the parent, which
 * clears it when the result is regenerated. `completedSteps` is saved with the set.
 */
"use client";

import { unwrap } from "@/features/learning/memory-helper/lib/action-result";
import Link from "next/link";
import { useState, useTransition } from "react";
import { AlertTriangle, BookmarkPlus, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MemoryResponse } from "@/features/learning/memory-helper/types";
import { saveMemorySetAction } from "../actions/crud";

interface SaveSetButtonProps {
  topic: string;
  technique: string;
  result: MemoryResponse;
  /** Done review steps to store with the new set. */
  completedSteps?: number[];
  /** Id of the set saved for this result, or null when not saved yet. */
  savedId: string | null;
  onSaved: (id: string) => void;
}

export function SaveSetButton({ topic, technique, result, completedSteps, savedId, onSaved }: SaveSetButtonProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const saved = savedId !== null;

  function save() {
    setError(null);
    startTransition(async () => {
      try {
        const set = unwrap(await saveMemorySetAction({ topic, technique, result, completed_steps: completedSteps }));
        onSaved(set.id);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save this set. Please try again.");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {saved ? (
        <Button asChild variant="outline" className="h-11 gap-2 max-md:w-full sm:h-11 md:h-9">
          <Link href={`/learning/memory-revision/${savedId}`}>
            <Check className="h-4 w-4 text-success" aria-hidden />
            Saved. Open revision
          </Link>
        </Button>
      ) : (
        <Button type="button" className="h-11 gap-2 max-md:w-full sm:h-11 md:h-9" disabled={isPending} onClick={save}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <BookmarkPlus className="h-4 w-4" aria-hidden />}
          {isPending ? "Saving…" : "Save for revision"}
        </Button>
      )}
      {error && (
        <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}
