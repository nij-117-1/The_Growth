/**
 * A Markdown text box with a Write and Preview switch, used for agent instructions and the
 * Prompt and Skill Studios. The preview uses the shared MarkdownContent renderer as one
 * document, so headings stay headings and nothing is collapsed into cards.
 */
"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { VoiceTextarea } from "@/features/voice";
import { cn } from "@/lib/utils";

interface MarkdownEditorProps {
  id: string;
  label: string;
  value: string;
  /** Omit for a read-only view, which opens on the preview. */
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Message under the box. Also marks the box invalid. */
  error?: string;
  hint?: ReactNode;
  /** Extra controls on the label row, for example an insert menu. */
  actions?: ReactNode;
  className?: string;
}

export function MarkdownEditor({ id, label, value, onChange, placeholder, disabled, error, hint, actions, className }: MarkdownEditorProps) {
  const [preview, setPreview] = useState(!onChange);
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        <div className="flex flex-wrap items-center gap-2 max-md:contents">
          {actions && <div className="max-md:order-last max-md:w-full max-md:*:w-full md:contents">{actions}</div>}
          <div className="flex rounded-lg border p-0.5" role="group" aria-label={`${label} view`}>
            {[false, true].map((isPreview) => (
              <Button
                key={String(isPreview)}
                type="button"
                variant={preview === isPreview ? "secondary" : "ghost"}
                size="sm"
                className="h-11 px-4 md:h-7 md:px-3"
                aria-pressed={preview === isPreview}
                onClick={() => setPreview(isPreview)}
              >
                {isPreview ? "Preview" : "Write"}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {preview ? (
        <div
          role="region"
          aria-label={`${label} preview`}
          tabIndex={0}
          className={cn("max-h-[32rem] min-h-48 overflow-auto rounded-lg border bg-muted/20 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}
        >
          {value.trim() ? (
            <MarkdownContent content={value} layout="prose" size="compact" listen={false} />
          ) : (
            <p className="text-sm text-muted-foreground">Nothing to preview yet.</p>
          )}
        </div>
      ) : (
        <VoiceTextarea
          id={id}
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={!onChange}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn("max-h-[32rem] min-h-48 font-mono text-base md:text-sm", className)}
        />
      )}

      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        <span>{hint ?? "Markdown is supported."}</span>
        <span className="tabular-nums">{words} {words === 1 ? "word" : "words"}</span>
      </div>
    </div>
  );
}
