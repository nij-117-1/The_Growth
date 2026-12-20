// src/features/promise-land/components/PromiseForm.tsx
/**
 * Add a goal or a promise. Clears only after a successful save, so a failed save keeps the text.
 */
"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { KIND_LABELS } from "../lib/promises";
import type { PromiseKind } from "../types";

export interface PromiseDraft {
  text: string;
  kind: PromiseKind;
  dueDate: string;
}

const EMPTY_DRAFT: PromiseDraft = { text: "", kind: "goal", dueDate: "" };

const KIND_HINTS: Record<PromiseKind, string> = {
  goal: "A goal is something you aim for.",
  promise: "A promise is something you have committed to yourself.",
};

/** Show the character counter only when the text gets close to the 300 limit. */
const COUNTER_FROM = 240;

interface PromiseFormProps {
  onAdd: (draft: PromiseDraft) => Promise<boolean>;
}

export function PromiseForm({ onAdd }: PromiseFormProps) {
  const [draft, setDraft] = useState<PromiseDraft>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [validation, setValidation] = useState<string | null>(null);
  const textRef = useRef<HTMLInputElement>(null);
  const textId = useId();
  const hintId = useId();
  const kindId = useId();
  const dateId = useId();
  const errorId = useId();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.text.trim()) {
      setValidation("Write what you are aiming for or promising.");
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
    <section aria-labelledby={`${textId}-heading`} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <h2 id={`${textId}-heading`} className="mb-3 text-base font-semibold">
        Add a goal or promise
      </h2>
      <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end" noValidate>
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor={textId}>What is it?</Label>
          <Input
            ref={textRef}
            id={textId}
            value={draft.text}
            maxLength={300}
            placeholder="e.g. Run 3 times this week, or Call my mum every Sunday"
            aria-invalid={validation ? true : undefined}
            aria-describedby={validation ? errorId : undefined}
            onChange={(event) => setDraft((current) => ({ ...current, text: event.target.value }))}
          />
          <div className="flex items-start justify-between gap-3">
            <p id={hintId} className="text-xs text-muted-foreground">
              {KIND_HINTS[draft.kind]}
            </p>
            {draft.text.length >= COUNTER_FROM && (
              <p className="shrink-0 text-xs tabular-nums text-muted-foreground" aria-live="off">
                {draft.text.length}/300
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:flex sm:items-end">
          <div className="space-y-1.5">
            <Label htmlFor={kindId}>Type</Label>
            <select
              id={kindId}
              aria-describedby={hintId}
              value={draft.kind}
              onChange={(event) => setDraft((current) => ({ ...current, kind: event.target.value as PromiseKind }))}
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-9 sm:w-32"
            >
              {(Object.keys(KIND_LABELS) as PromiseKind[]).map((kind) => (
                <option key={kind} value={kind}>
                  {KIND_LABELS[kind]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={dateId}>Due (optional)</Label>
            <Input
              id={dateId}
              type="date"
              value={draft.dueDate}
              onChange={(event) => setDraft((current) => ({ ...current, dueDate: event.target.value }))}
              className="sm:w-40"
            />
          </div>
        </div>

        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
          <p id={errorId} role={validation ? "alert" : undefined} className="min-h-5 text-sm text-destructive">
            {validation}
          </p>
          <Button type="submit" disabled={saving} className="min-h-11 sm:min-h-8">
            <Plus aria-hidden="true" />
            {saving ? "Saving…" : "Add to Promise Land"}
          </Button>
        </div>
      </form>
    </section>
  );
}
