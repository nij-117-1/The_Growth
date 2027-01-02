// src/features/promise-land/components/PromiseForm.tsx
/**
 * Add a goal or a promise. Clears only after a successful save, so a failed save keeps the text.
 */
"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { VoiceInput } from "@/features/voice";
import type { PromiseKind } from "../types";
import { KindPicker } from "./KindPicker";

export interface PromiseDraft {
  text: string;
  description: string;
  kind: PromiseKind;
  dueDate: string;
}

const EMPTY_DRAFT: PromiseDraft = { text: "", description: "", kind: "goal", dueDate: "" };

/** Show the character counter only when the text gets close to the 300 limit. */
const COUNTER_FROM = 240;

/** Starting points for someone with an empty list. They fill the form, so the text can be changed. */
const EXAMPLES: { text: string; kind: PromiseKind }[] = [
  { text: "Walk 20 minutes after lunch", kind: "goal" },
  { text: "Call my parents every Sunday", kind: "promise" },
];

interface PromiseFormProps {
  onAdd: (draft: PromiseDraft) => Promise<boolean>;
  showExamples: boolean;
}

export function PromiseForm({ onAdd, showExamples }: PromiseFormProps) {
  const [draft, setDraft] = useState<PromiseDraft>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [validation, setValidation] = useState<string | null>(null);
  /** Type and date appear once the user starts, so the list stays near the top. */
  const [started, setStarted] = useState(false);
  const textRef = useRef<HTMLInputElement>(null);
  const textId = useId();
  const dateId = useId();
  const descriptionId = useId();
  const errorId = useId();
  const showOptions = started || draft.text !== "";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.text.trim()) {
      setValidation("Write what you are aiming for or promising.");
      textRef.current?.focus();
      return;
    }
    setValidation(null);
    setSaving(true);
    const saved = await onAdd(draft);
    setSaving(false);
    if (saved) {
      setDraft(EMPTY_DRAFT);
      // Keep the keyboard flow going: the user can type the next item straight away.
      textRef.current?.focus();
    }
  }

  return (
    <section aria-label="Add a goal or promise" className="rounded-2xl border border-border bg-card p-4">
      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor={textId}>Add a goal or promise</Label>
          <div className="flex gap-2">
            <VoiceInput
              ref={textRef}
              id={textId}
              wrapperClassName="min-w-0 flex-1"
              value={draft.text}
              maxLength={300}
              placeholder="e.g. Run 3 times this week"
              enterKeyHint="done"
              aria-invalid={validation ? true : undefined}
              aria-describedby={validation ? errorId : undefined}
              onFocus={() => setStarted(true)}
              onChange={(event) => {
                setValidation(null);
                setDraft((current) => ({ ...current, text: event.target.value }));
              }}
            />
            <Button type="submit" disabled={saving} className="h-11 md:h-8">
              <Plus aria-hidden="true" />
              {saving ? "Saving…" : "Add"}
            </Button>
          </div>
          {validation ? (
            <p id={errorId} role="alert" className="text-sm text-destructive">
              {validation}
            </p>
          ) : null}
          {draft.text.length >= COUNTER_FROM ? (
            <p className="text-right text-xs tabular-nums text-muted-foreground">{draft.text.length}/300</p>
          ) : null}
        </div>

        {showOptions ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor={descriptionId}>Description (optional)</Label>
              <Textarea
                id={descriptionId}
                value={draft.description}
                maxLength={1000}
                placeholder="Add details, why it matters, or the first step"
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
          </div>
        ) : null}

        {showExamples ? (
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>Or start from:</span>
            {EXAMPLES.map((example) => (
              <Button
                key={example.text}
                type="button"
                variant="outline"
                className="h-auto min-h-11 whitespace-normal md:min-h-8"
                onClick={() => {
                  setValidation(null);
                  setDraft({ ...EMPTY_DRAFT, ...example });
                  textRef.current?.focus();
                }}
              >
                {example.text}
              </Button>
            ))}
          </div>
        ) : null}
      </form>
    </section>
  );
}
