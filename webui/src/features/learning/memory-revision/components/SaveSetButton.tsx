// src/features/learning/memory-revision/components/SaveSetButton.tsx
/**
 * Saves the current Memory Helper result for later revision. Once saved, the
 * button links to the revision page. Regenerating produces a new result, so the
 * saved state resets for it.
 */
"use client";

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
}

export function SaveSetButton({ topic, technique, result }: SaveSetButtonProps) {
  const [savedFor, setSavedFor] = useState<MemoryResponse | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const saved = savedFor === result && savedId !== null;

  function save() {
    setError(null);
    startTransition(async () => {
      try {
        const set = await saveMemorySetAction({ topic, technique, result });
        setSavedFor(result);
        setSavedId(set.id);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save this set. Please try again.");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {saved ? (
        <Button asChild variant="outline" className="h-11 gap-2 sm:h-9">
          <Link href={`/learning/memory-revision/${savedId}`}>
            <Check className="h-4 w-4 text-emerald-500" aria-hidden />
            Saved. Open revision
          </Link>
        </Button>
      ) : (
        <Button type="button" variant="outline" className="h-11 gap-2 sm:h-9" disabled={isPending} onClick={save}>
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
