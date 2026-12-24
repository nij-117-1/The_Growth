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
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" className="h-11 gap-2 sm:h-8" onClick={onSave} disabled={isSaved}>
        {isSaved ? (
          <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Bookmark className="h-4 w-4" aria-hidden="true" />
        )}
        {isSaved ? "Saved" : "Save"}
      </Button>
      <Button type="button" variant="outline" className="h-11 gap-2 sm:h-8" onClick={onTryAnother} disabled={disabled}>
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        Try another
      </Button>
      <ResultActions getText={getText} filename={filename} />
    </div>
  );
}
