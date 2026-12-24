// src/features/learning/explainer/components/FormActions.tsx
/**
 * Shared submit row for Explainer tool forms: renders the async error banner
 * and the submit button with a loading spinner, so every tool has identical
 * visual feedback while a Server Action runs.
 *
 * Phones (below md): the wrapper is `contents`, so the button can stick to the bottom of the screen
 * for the whole height of the form, while the error stays above it and the note below it.
 */
"use client";

import { Button } from "@/components/ui/button";
import { AlertTriangle, Loader2, Wand2 } from "lucide-react";

interface FormActionsProps {
  isPending: boolean;
  disabled?: boolean;
  error?: string | null;
  submitLabel: string;
  submitPendingLabel: string;
  /** Optional line under the button, e.g. what the AI feature sends to the model. */
  note?: string;
}

export function FormActions({
  isPending,
  disabled,
  error,
  submitLabel,
  submitPendingLabel,
  note,
}: FormActionsProps) {
  return (
    <div data-form-actions className="space-y-2 pt-2 max-md:contents lg:sticky lg:bottom-0 lg:z-10 lg:-mx-1 lg:border-t lg:border-border/60 lg:bg-background/95 lg:px-1 lg:pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:pt-3 lg:backdrop-blur lg:supports-[backdrop-filter]:bg-background/80">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 max-md:col-span-full max-md:mt-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive animate-in slide-in-from-top-2 motion-reduce:animate-none"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="max-md:sticky max-md:bottom-0 max-md:z-10 max-md:col-span-full max-md:bg-background/95 max-md:pt-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-md:backdrop-blur">
        <Button type="submit" size="lg" disabled={disabled || isPending} className="h-12 w-full gap-2 text-base sm:h-12 md:h-9 lg:text-sm">
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
              {submitPendingLabel}
            </>
          ) : (
            <>
              <Wand2 className="h-4 w-4" />
              {submitLabel}
            </>
          )}
        </Button>
      </div>
      {note && <p className="text-xs text-muted-foreground max-md:col-span-full">{note}</p>}
      <p className="hidden text-center text-xs text-muted-foreground lg:[form:has(textarea)_&]:block">
        In a multi-line field, press <kbd className="rounded border bg-muted px-1 font-sans">Ctrl</kbd>/
        <kbd className="rounded border bg-muted px-1 font-sans">⌘</kbd> +{" "}
        <kbd className="rounded border bg-muted px-1 font-sans">Enter</kbd> to run
      </p>
    </div>
  );
}
