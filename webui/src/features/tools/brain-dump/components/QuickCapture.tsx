"use client";
// The capture box: type, save, carry on. The draft is kept in the browser until the note is saved.

import { useEffect, useRef, useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { createNoteAction } from "../actions";
import type { Note } from "../types";

const DRAFT_KEY = "tools.brain-dump.draft.v1";
/** Matches BODY_MAX in actions.ts. Longer text is cut on the server, so the box stops it here and says so. */
const BODY_MAX_LENGTH = 20000;
const BODY_WARN_AT = 18000;

interface QuickCaptureProps {
  /** Scopes the local draft, so a shared browser never shows another person's draft. */
  owner: string;
  onSaved: (note: Note) => void;
  /** Focus the box on load. Skipped on touch screens, where it would open the keyboard. */
  autoFocus?: boolean;
}

export function QuickCapture({ owner, onSaved, autoFocus = false }: QuickCaptureProps) {
  const draftKey = `${DRAFT_KEY}:${owner}`;
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState(0);

  useEffect(() => {
    // Hydration pattern: reading a client store into state after mount.
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const draft = window.localStorage.getItem(draftKey) ?? "";
      setText((typed) => typed || draft);
    } catch {
      // Storage may be disabled. The draft is only a convenience.
    }
    setDraftLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [draftKey]);

  useEffect(() => {
    if (!draftLoaded) return;
    try {
      window.localStorage.setItem(draftKey, text);
    } catch {
      // Storage may be full or disabled.
    }
  }, [draftKey, draftLoaded, text]);

  useEffect(() => {
    if (autoFocus && window.matchMedia("(pointer: fine)").matches) fieldRef.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  async function save() {
    if (pending) return;
    if (!text.trim()) {
      setError("Type something first. Anything counts.");
      fieldRef.current?.focus();
      return;
    }
    setPending(true);
    setError(null);
    const result = await createNoteAction(text).catch(() => ({
      ok: false as const,
      error: "Could not reach the server. Your text is still here.",
    }));
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setText("");
    setSavedCount((count) => count + 1);
    fieldRef.current?.focus();
    onSaved(result.data);
  }

  return (
    <form
      className="flex flex-col gap-2"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <Label htmlFor="bd-capture">What&apos;s on your mind?</Label>
      <VoiceTextarea
        ref={fieldRef}
        id="bd-capture"
        className="max-h-96 min-h-32"
        placeholder="e.g. Call the bank about the card #admin"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setError(null);
          setSavedCount(0);
        }}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();
            void save();
          }
        }}
        readOnly={pending}
        maxLength={BODY_MAX_LENGTH}
        aria-invalid={error !== null}
        aria-describedby={error ? "bd-capture-error bd-capture-hint" : "bd-capture-hint"}
      />
      {error ? (
        <p id="bd-capture-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id="bd-capture-hint" className="text-xs text-muted-foreground">
          {text.length >= BODY_WARN_AT
            ? `${text.length.toLocaleString()} of ${BODY_MAX_LENGTH.toLocaleString()} characters used. `
            : ""}
          <span className="pointer-coarse:hidden">Ctrl or ⌘ + Enter saves. </span>
          Unsaved text stays in this browser.
        </p>
        <Button type="submit" className="h-11 w-full sm:h-9 sm:w-auto" disabled={pending}>
          <Save />
          {pending ? "Saving…" : "Save note"}
        </Button>
      </div>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {savedCount > 0 ? "Saved. Keep going." : ""}
      </p>
    </form>
  );
}
