// src/features/linguistic/idioms/components/results/IdiomActions.tsx
/**
 * Toolbar above the idiom result: hear it, save it to the list, or try another.
 */
"use client";

import { Bookmark, BookmarkCheck, RefreshCw, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface IdiomActionsProps {
  isSaved: boolean;
  disabled: boolean;
  onSpeak: () => void;
  onSave: () => void;
  onTryAnother: () => void;
}

export function IdiomActions({ isSaved, disabled, onSpeak, onSave, onTryAnother }: IdiomActionsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" className="h-11 gap-2 lg:h-8" onClick={onSpeak}>
        <Volume2 className="h-4 w-4" aria-hidden="true" />
        Hear it
      </Button>
      <Button
        type="button"
        variant="outline"
        className="h-11 gap-2 lg:h-8"
        onClick={onSave}
        disabled={isSaved}
        aria-label={isSaved ? "Idiom already saved" : "Save this idiom"}
      >
        {isSaved ? (
          <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Bookmark className="h-4 w-4" aria-hidden="true" />
        )}
        {isSaved ? "Saved" : "Save"}
      </Button>
      <Button
        type="button"
        variant="outline"
        className="h-11 gap-2 lg:h-8"
        onClick={onTryAnother}
        disabled={disabled}
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        Try another
      </Button>
    </div>
  );
}
