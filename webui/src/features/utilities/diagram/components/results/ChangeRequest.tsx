/**
 * "What should change?" box under a finished diagram. Each request edits the
 * current code, so the user can iterate in words without going back to the form.
 */
"use client";

import { Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/features/learning/explainer/components/fields";

interface ChangeRequestProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  busy: boolean;
  /** Error from the last change request. The text the user typed is kept. */
  error: string | null;
}

export function ChangeRequest({ value, onChange, onSubmit, busy, error }: ChangeRequestProps) {
  return (
    <form
      className="space-y-3 rounded-xl border border-border bg-card p-3 sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (value.trim() && !busy) onSubmit();
      }}
    >
      <TextareaField
        htmlFor="change-instruction"
        label="What should change?"
        placeholder="e.g. Make it left to right, and add a step for two-factor codes"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={busy}
        hint="AI-generated. Sends this request, the current code and your details to the AI model. Ctrl+Enter to send."
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button
        type="submit"
        className="h-11 w-full gap-2 sm:w-auto lg:h-9"
        disabled={busy || !value.trim()}
      >
        <Wand2 className="h-4 w-4" aria-hidden />
        Update diagram
      </Button>
    </form>
  );
}
