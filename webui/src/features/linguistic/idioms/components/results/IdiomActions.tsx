/**
 * Toolbar above the idiom result: save it, try another, copy or download the lesson.
 */
"use client";

import { Bookmark, BookmarkCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";

interface IdiomActionsProps {
  isSaved: boolean;
  disabled: boolean;
  onSave: () => void;
  onTryAnother: () => void;
  getText: () => string;
  filename: string;
}

export function IdiomActions({ isSaved, disabled, onSave, onTryAnother, getText, filename }: IdiomActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:border-t max-md:bg-background/95 max-md:pt-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-md:backdrop-blur">
      <Button type="button" className="h-11 gap-2 max-md:flex-1 md:h-8" onClick={onSave} disabled={isSaved}>
        {isSaved ? (
          <BookmarkCheck className="h-4 w-4 max-[359px]:hidden" aria-hidden="true" />
        ) : (
          <Bookmark className="h-4 w-4 max-[359px]:hidden" aria-hidden="true" />
        )}
        {isSaved ? "Saved" : "Save"}
      </Button>
      <Button type="button" variant="outline" className="h-11 gap-2 max-md:flex-1 md:h-8" onClick={onTryAnother} disabled={disabled}>
        <RefreshCw className="h-4 w-4 max-[359px]:hidden" aria-hidden="true" />
        Try another
      </Button>
      <ResultActions getText={getText} filename={filename} />
    </div>
  );
}
