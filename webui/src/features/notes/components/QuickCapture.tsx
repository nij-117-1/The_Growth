"use client";

// src/features/notes/components/QuickCapture.tsx
/** Type and save in one step. The unsaved text is kept in this browser. */
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";
import { captureNoteAction } from "../actions/capture";

/** The old Brain Dump key, so text left unsaved there shows up here. */
const DRAFT_KEY = "tools.brain-dump.draft.v1";

export function QuickCapture({ owner, onSaved }: { owner: string; onSaved: (path: string) => void }) {
  const draftKey = `${DRAFT_KEY}:${owner}`;
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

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

  async function save() {
    if (pending) return;
    if (!text.trim()) {
      setError("Type something first.");
      fieldRef.current?.focus();
      return;
    }
    setPending(true);
    setError(null);
    const result = await captureNoteAction(text).catch(() => ({
      ok: false as const,
      error: "Could not reach the server. Your text is still here.",
    }));
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setText("");
    setSaved(result.data.replace(/\.md$/i, ""));
    onSaved(result.data);
  }

  return (
    <form
      className="space-y-1"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <label htmlFor="notes-capture" className="sr-only">
        Quick capture
      </label>
      <VoiceTextarea
        ref={fieldRef}
        id="notes-capture"
        className="max-h-40 min-h-11"
        placeholder="Quick capture: what’s on your mind?"
        value={text}
        maxLength={20000}
        readOnly={pending}
        onChange={(event) => {
          setText(event.target.value);
          setError(null);
          setSaved(null);
        }}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();
            void save();
          }
        }}
        aria-invalid={error !== null}
      />
      {text.trim() ? (
        <Button type="submit" variant="secondary" className="min-h-11 w-full lg:min-h-8" disabled={pending} title="Ctrl or ⌘ + Enter">
          {pending ? "Saving…" : "Save note"}
        </Button>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <p role="status" className="truncate text-xs text-muted-foreground empty:hidden">
        {saved ? `Saved to ${saved}` : ""}
      </p>
    </form>
  );
}
