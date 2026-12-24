"use client";

// src/features/notes/components/NameDialog.tsx
/** Small accessible dialog that asks for a name (new note, new folder, rename). */
import { useState, type FormEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { nameError } from "../lib/markdown-prep";

interface NameDialogProps {
  open: boolean;
  title: string;
  description: string;
  initialValue: string;
  submitLabel: string;
  /* Mount this component only while the dialog is open; each mount starts fresh. */
  /** Returns an error message to show, or null when the action succeeded. */
  onSubmit: (value: string) => Promise<string | null>;
  onOpenChange: (open: boolean) => void;
}

export function NameDialog({
  open,
  title,
  description,
  initialValue,
  submitLabel,
  onSubmit,
  onOpenChange,
}: NameDialogProps) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = nameError(value);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(true);
    const message = await onSubmit(value.trim());
    setBusy(false);
    if (message) setError(message);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="notes-name-input">Name</Label>
            <VoiceInput
              id="notes-name-input"
              value={value}
              autoFocus
              onFocus={(e) => e.currentTarget.select()}
              autoComplete="off"
              enterKeyHint="done"
              maxLength={120}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "notes-name-error" : undefined}
              onChange={(e) => {
                setValue(e.target.value);
                setError(null);
              }}
            />
            {error ? (
              <p id="notes-name-error" role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
