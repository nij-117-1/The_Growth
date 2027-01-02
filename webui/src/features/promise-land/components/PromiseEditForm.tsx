// src/features/promise-land/components/PromiseEditForm.tsx
/**
 * Inline editor for one goal or promise. Replaces the row while open. Escape cancels.
 * The text input takes focus when it opens. The draft is kept on failure, so the user can retry.
 */
"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { PromiseItem } from "../types";
import { KindPicker } from "./KindPicker";
import type { PromiseDraft } from "./PromiseForm";

interface PromiseEditFormProps {
  item: PromiseItem;
  saving: boolean;
  error: string | null;
  onSave: (draft: PromiseDraft) => void;
  onCancel: () => void;
}

export function PromiseEditForm({ item, saving, error, onSave, onCancel }: PromiseEditFormProps) {
  const [draft, setDraft] = useState<PromiseDraft>({
    text: item.text,
    description: item.description,
    kind: item.kind,
    dueDate: item.dueDate ?? "",
  });
  const [validation, setValidation] = useState<string | null>(null);
  const textRef = useRef<HTMLInputElement>(null);
  const baseId = useId();
  const textId = `${baseId}-text`;
  const dateId = `${baseId}-date`;
  const descriptionId = `${baseId}-description`;
  const errorId = `${baseId}-error`;

  useEffect(() => {
    textRef.current?.focus();
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.text.trim()) {
      setValidation("Write what you are aiming for or promising.");
      textRef.current?.focus();
      return;
    }
    setValidation(null);
    onSave(draft);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape" && !saving) {
      event.preventDefault();
      onCancel();
    }
  }

  const message = validation ?? error;

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      noValidate
      aria-label={`Edit “${item.text}”`}
      className="w-full space-y-3"
    >
      <div className="space-y-1.5">
        <Label htmlFor={textId}>What is it?</Label>
        <Input
          ref={textRef}
          id={textId}
          value={draft.text}
          maxLength={300}
          aria-invalid={message ? true : undefined}
          aria-describedby={message ? errorId : undefined}
          onChange={(event) => setDraft((current) => ({ ...current, text: event.target.value }))}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={descriptionId}>Description (optional)</Label>
        <Textarea
          id={descriptionId}
          value={draft.description}
          maxLength={1000}
          onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
          className="min-h-20"
        />
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <KindPicker value={draft.kind} onChange={(kind) => setDraft((current) => ({ ...current, kind }))} />
        <div className="space-y-1.5">
          <Label htmlFor={dateId}>Due (optional)</Label>
          <Input
            id={dateId}
            type="date"
            value={draft.dueDate}
            onChange={(event) => setDraft((current) => ({ ...current, dueDate: event.target.value }))}
            className="w-44"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p id={errorId} role="alert" className="min-h-5 text-sm text-destructive">
          {message ?? ""}
        </p>
        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-muted-foreground sm:inline">Esc cancels</span>
          <Button type="button" variant="ghost" className="min-h-11 sm:min-h-8" disabled={saving} onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" className="min-h-11 sm:min-h-8" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </div>
    </form>
  );
}
