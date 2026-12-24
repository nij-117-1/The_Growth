// src/features/learning/roadmap/components/InlineEditForm.tsx
/**
 * Inline rename form: swaps the item title for an input with save/cancel.
 * Mounts fresh on every edit, so the draft always starts from the current
 * title (no effect syncing needed).
 */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { VoiceInput } from "@/features/voice";
import { Check, X } from "lucide-react";

interface InlineEditFormProps {
  initialValue: string;
  onSave: (title: string) => void;
  onCancel: () => void;
  disabled?: boolean;
}

export function InlineEditForm({
  initialValue,
  onSave,
  onCancel,
  disabled,
}: InlineEditFormProps) {
  const [draft, setDraft] = useState(initialValue);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    onSave(title);
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-w-0 flex-1 items-center gap-1.5">
      <VoiceInput
        value={draft}
        wrapperClassName="min-w-0 flex-1"
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onCancel();
        }}
        aria-label="New name"
        autoFocus
        disabled={disabled}
        className="h-11 sm:h-11 bg-transparent md:h-8"
      />
      <Button type="submit" size="icon-sm" variant="ghost" className="size-11 md:size-7" disabled={disabled} aria-label="Save name">
        <Check className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        className="size-11 md:size-7"
        disabled={disabled}
        aria-label="Cancel edit"
        onClick={onCancel}
      >
        <X className="h-4 w-4" />
      </Button>
    </form>
  );
}
