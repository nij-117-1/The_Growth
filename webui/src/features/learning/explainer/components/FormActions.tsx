// src/features/learning/explainer/components/FormActions.tsx
/**
 * Shared submit row for Explainer tool forms: renders the async error banner
 * and the submit button with a loading spinner, so every tool has identical
 * visual feedback while a Server Action runs.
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
}

export function FormActions({
  isPending,
  disabled,
  error,
  submitLabel,
  submitPendingLabel,
}: FormActionsProps) {
  return (
    <div data-form-actions className="sticky bottom-0 z-10 -mx-1 space-y-2 border-t border-border/60 bg-background/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive animate-in slide-in-from-top-2"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Button type="submit" size="lg" disabled={disabled || isPending} className="h-12 w-full gap-2 text-base lg:h-9 lg:text-sm">
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {submitPendingLabel}
          </>
        ) : (
          <>
            <Wand2 className="h-4 w-4" />
            {submitLabel}
          </>
        )}
      </Button>
      <p className="hidden text-center text-xs text-muted-foreground lg:block">
        Press <kbd className="rounded border bg-muted px-1 font-sans">Ctrl</kbd>/
        <kbd className="rounded border bg-muted px-1 font-sans">⌘</kbd> +{" "}
        <kbd className="rounded border bg-muted px-1 font-sans">Enter</kbd> to run
      </p>
    </div>
  );
}
