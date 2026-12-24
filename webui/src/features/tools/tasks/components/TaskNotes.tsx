/** Task notes: plain typing on the Write side, rendered Markdown on the Preview side. */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { VoiceTextarea } from "@/features/voice";

/** Single line breaks typed in notes stay as line breaks in the preview. */
const PREVIEW_COMPONENTS = {
  p: ({ children }: { children?: React.ReactNode }) => (
    <div className="break-words whitespace-pre-line [&:not(:first-child)]:mt-3">{children}</div>
  ),
};

export function TaskNotes({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  // Saved notes open as they read; an empty task opens ready to type.
  const [mode, setMode] = useState<"write" | "preview">(value.trim() ? "preview" : "write");

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-2">
        {mode === "write" ? <Label htmlFor="task-notes">Notes</Label> : <span className="text-sm font-medium">Notes</span>}
        <div role="group" aria-label="Notes mode" className="flex gap-1">
          {(["write", "preview"] as const).map((option) => (
            <Button
              key={option}
              type="button"
              variant={mode === option ? "secondary" : "ghost"}
              aria-pressed={mode === option}
              className="h-11 md:h-7"
              onClick={() => setMode(option)}
            >
              {option === "write" ? "Write" : "Preview"}
            </Button>
          ))}
        </div>
      </div>
      {mode === "write" ? (
        <>
          <VoiceTextarea
            id="task-notes"
            value={value}
            placeholder="Add details, links, or a checklist"
            aria-describedby="task-notes-help"
            className="min-h-32"
            onChange={(event) => onChange(event.target.value)}
          />
          <p id="task-notes-help" className="text-xs text-muted-foreground">
            Markdown works: **bold**, - list, - [ ] checklist, [link](https://…).
          </p>
        </>
      ) : value.trim() ? (
        <div className="min-h-32 min-w-0 rounded-lg border px-3 py-2">
          {/* Math is off so amounts such as "$5 and $10" stay as written. */}
          <MarkdownContent
            content={value}
            layout="prose"
            size="compact"
            listen={false}
            enableMath={false}
            components={PREVIEW_COMPONENTS}
            ariaLabel="Notes preview"
          />
        </div>
      ) : (
        <p className="min-h-32 rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">Nothing to preview yet.</p>
      )}
    </div>
  );
}
