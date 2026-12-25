/** "Save word" control used by the language tools. Saving the same word again changes nothing. */
"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { addWordsAction } from "../actions/words";
import { wordKey } from "../lib/words";
import type { NewWord } from "../types";

export function SaveWordButton({ word, className }: { word: NewWord; className?: string }) {
  const key = wordKey(word.language, word.text);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const saved = savedKey === key;

  if (!word.text.trim() || !word.meaning.trim()) return null;

  if (saved) {
    return (
      <Button asChild variant="ghost" size="sm" className={cn("h-11 gap-1.5 md:h-8", className)}>
        <Link href="/linguistic/words">
          <BookmarkCheck className="size-4 text-success" aria-hidden />
          Saved
        </Link>
      </Button>
    );
  }

  function save() {
    startTransition(async () => {
      try {
        const result = await addWordsAction([word]);
        if (result.ok) setSavedKey(key);
        else toast.error(result.error);
      } catch {
        toast.error("Could not reach the server. Try saving again.");
      }
    });
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={cn("h-11 gap-1.5 md:h-8", className)}
      disabled={isPending}
      onClick={save}
      aria-label={`Save to My Words: ${word.text}`}
    >
      <Bookmark className="size-4" aria-hidden />
      {isPending ? "Saving…" : "Save word"}
    </Button>
  );
}
