"use client";

/**
 * "Write or edit with AI" for an agent's system prompt. It sits under the prompt box in a
 * collapsed panel. With an empty box it writes a prompt from a description; with text in the box
 * it applies a change request. The result replaces the box text, and Undo restores the previous text.
 */
import { useState } from "react";
import { Sparkles, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { writeSystemPromptAction, type PromptWriterKind } from "../actions/prompt-writer-actions";

interface PromptAssistProps {
  kind: PromptWriterKind;
  /** Prefix for DOM ids, so two panels on one page do not clash. */
  idPrefix: string;
  /** The system prompt text the panel writes into. */
  value: string;
  onChange: (value: string) => void;
  /** Used as context for the model. */
  name: string;
  description: string;
  disabled?: boolean;
}

export function PromptAssist({ kind, idPrefix, value, onChange, name, description, disabled }: PromptAssistProps) {
  const [request, setRequest] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [previous, setPrevious] = useState<string | null>(null);

  const hasText = value.trim().length > 0;
  const mode = hasText ? "edit" : "write";

  async function run() {
    if (busy || !request.trim()) return;
    setBusy(true);
    setError("");
    setNote("");
    const result = await writeSystemPromptAction({
      kind,
      mode,
      current: value,
      request,
      name,
      description,
    }).catch(() => ({ ok: false as const, error: "Could not reach the server. Try again." }));
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPrevious(value);
    onChange(result.prompt);
    setNote(result.note);
  }

  function undo() {
    if (previous === null) return;
    onChange(previous);
    setPrevious(null);
    setNote("");
  }

  const requestId = `${idPrefix}-ai-request`;

  return (
    <details className="rounded-md border bg-muted/20 px-3 text-sm">
      <summary className="min-h-11 cursor-pointer content-center py-2 font-medium md:min-h-8">
        <span className="inline-flex items-center gap-2">
          <Sparkles className="size-4 text-muted-foreground" aria-hidden="true" />
          {mode === "write" ? "Write the instructions with AI" : "Edit the instructions with AI"}
        </span>
      </summary>

      <div className="space-y-3 pb-3">
        <div className="space-y-1.5">
          <Label htmlFor={requestId}>{mode === "write" ? "What should it do?" : "What should change?"}</Label>
          <VoiceTextarea
            id={requestId}
            rows={2}
            maxLength={1000}
            disabled={disabled || busy}
            value={request}
            onChange={(event) => setRequest(event.target.value)}
            placeholder={
              mode === "write"
                ? "e.g. Help new customers with returns. Friendly, short answers, and hand off refunds to a person."
                : "e.g. Make it shorter and more formal, and add a rule to never give medical advice."
            }
            className="min-h-16 text-base md:text-sm"
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            The AI writes the text in the box above. Your name, description, this request, and the current text go to the AI model set in Settings &gt; AI. Review it before saving.
          </p>
          <div className="flex shrink-0 gap-2">
            {previous !== null && (
              <Button type="button" variant="outline" className="h-11 md:h-8" onClick={undo} disabled={busy}>
                <Undo2 aria-hidden="true" />
                Undo AI change
              </Button>
            )}
            <Button type="button" variant="outline" className="h-11 md:h-8" onClick={run} disabled={disabled || busy || !request.trim()}>
              <Sparkles aria-hidden="true" />
              {busy ? "Working…" : mode === "write" ? "Write" : "Apply change"}
            </Button>
          </div>
        </div>

        {busy && <p role="status" className="text-xs text-muted-foreground">Writing the instructions…</p>}
        {note && !busy && <p role="status" className="text-xs text-muted-foreground">AI-generated: {note}</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
    </details>
  );
}
