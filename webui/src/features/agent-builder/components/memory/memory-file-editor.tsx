/**
 * Editor for one memory file. The parent holds the draft, so it can warn before the
 * file or agent changes. Saving fails, and the edit is kept, if the file changed meanwhile.
 */
"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";
import { cn } from "@/lib/utils";
import { saveMemoryFile } from "../../actions/memory-actions";
import { fileLabel } from "../../lib/memory-text";
import { isDirty, type Draft } from "./use-unsaved-warning";

interface MemoryFileEditorProps {
  /** Null for a shared file (profile.md). */
  agentId: string | null;
  path: string;
  /** The text as it is saved now. */
  saved: string;
  draft: Draft | null;
  onDraftChange: (draft: Draft | null) => void;
  onSaved: () => void;
  /** Loads the file again. */
  onReload: () => void;
  placeholder?: string;
  /** Extra buttons on the left of the action bar. */
  actions?: ReactNode;
  inDialog?: boolean;
}

export function MemoryFileEditor({ agentId, path, saved, draft, onDraftChange, onSaved, onReload, placeholder, actions, inDialog }: MemoryFileEditorProps) {
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();
  const text = draft?.text ?? saved;
  const base = draft?.base ?? saved;
  const stale = isDirty(draft) && base !== saved;

  function save() {
    startSaving(async () => {
      try {
        const result = await saveMemoryFile(agentId, path, text, base);
        if (!result.ok) return setError(result.error);
        setError("");
        onDraftChange(null);
        toast.success(`${fileLabel(path)} saved`);
        onSaved();
      } catch {
        setError("Could not save. Check your connection and try again.");
      }
    });
  }

  function reload() {
    setError("");
    onDraftChange(null);
    onReload();
  }

  return (
    <div className="space-y-3">
      <VoiceTextarea
        value={text}
        onChange={(event) => onDraftChange({ base, text: event.target.value })}
        readOnly={saving}
        className={cn(
          "min-h-64 scroll-mb-24 font-mono text-base md:text-sm",
          // Phones: the text scrolls inside the field so Save stays close.
          inDialog ? "max-md:max-h-[40dvh] max-md:min-h-40" : "max-md:max-h-[55dvh]",
        )}
        placeholder={placeholder}
        aria-label={`Contents of ${fileLabel(path)}`}
      />
      {(error || stale) && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
          <span>{error || "This file changed since you started editing."}</span>
          <Button variant="outline" size="sm" className="h-11 md:h-7" onClick={reload}>
            Discard my edit and reload
          </Button>
        </div>
      )}
      <div
        className={cn(
          "flex flex-wrap items-center justify-end gap-2 max-md:sticky max-md:z-10 max-md:py-2",
          inDialog ? "max-md:-bottom-4 max-md:bg-popover" : "max-md:bottom-0 max-md:bg-card",
        )}
      >
        {actions && <div className="mr-auto flex flex-wrap items-center gap-2">{actions}</div>}
        {isDirty(draft) && <span className="text-xs text-muted-foreground">Unsaved changes</span>}
        <Button className="h-11 max-md:flex-1 md:h-8" onClick={save} disabled={saving || !isDirty(draft)}>
          {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
          Save
        </Button>
      </div>
    </div>
  );
}
