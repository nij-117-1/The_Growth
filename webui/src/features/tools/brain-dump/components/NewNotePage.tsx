"use client";
// New note: one capture box for the body. The draft is kept in the browser until the note is saved.
// Ported from the RN NewNoteForm and useNewNote hook.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { createNoteAction } from "../actions";

const NEW_NOTE_DRAFT_KEY = "tools.brain-dump.draft.v1";
/** Matches BODY_MAX in actions.ts. Longer text is cut on the server, so the box stops it here and says so. */
const BODY_MAX_LENGTH = 20000;
const BODY_WARN_AT = 18000;

/** One draft per signed-in user, so a shared browser never shows another person's draft. */
function draftKeyFor(owner: string): string {
  return `${NEW_NOTE_DRAFT_KEY}:${owner}`;
}

export function NewNotePage({ owner }: { owner: string }) {
  const router = useRouter();
  const draftKey = draftKeyFor(owner);
  const [text, setText] = useState("");
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Hydration pattern: reading a client store into state after mount.
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const saved = window.localStorage.getItem(draftKey);
      setText(saved ?? "");
    } catch {
      setText("");
    }
    setDraftLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [draftKey]);

  useEffect(() => {
    if (!draftLoaded) return;
    try {
      window.localStorage.setItem(draftKey, text);
    } catch {
      // Storage may be full or disabled. The draft is only a convenience.
    }
  }, [draftKey, draftLoaded, text]);

  function changeText(value: string) {
    setText(value);
    setError(null);
  }

  async function save() {
    if (!text.trim()) {
      setError("Type something first. Anything counts.");
      return;
    }
    setPending(true);
    setError(null);
    const result = await createNoteAction(text);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      // Nothing to do: the draft is only a convenience.
    }
    router.push("/tools/brain-dump");
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">New note</h1>
        <p className="text-sm text-muted-foreground">What&apos;s on your mind? Add #tags to group ideas.</p>
      </header>
      <Card>
        <CardHeader className="sr-only">
          <CardTitle>Brain dump</CardTitle>
          <CardDescription>Note form</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="bd-capture">Brain dump</Label>
            <VoiceTextarea
              id="bd-capture"
              className="min-h-48"
              placeholder="What's on your mind? Add #tags to group ideas."
              value={text}
              onChange={(event) => changeText(event.target.value)}
              onKeyDown={(event) => {
                // Ctrl+Enter or Cmd+Enter saves without leaving the keyboard.
                if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                  event.preventDefault();
                  void save();
                }
              }}
              disabled={pending}
              maxLength={BODY_MAX_LENGTH}
            />
            <p className="text-xs text-muted-foreground">
              {text.length >= BODY_WARN_AT
                ? `${text.length.toLocaleString()} of ${BODY_MAX_LENGTH.toLocaleString()} characters used. `
                : ""}
              Kept in this browser until you save. Ctrl+Enter saves.
            </p>
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="h-11 sm:h-9" onClick={() => void save()} disabled={pending}>
              <Save />
              {pending ? "Saving…" : "Save note"}
            </Button>
            <Link href="/tools/brain-dump" className={buttonVariants({ variant: "outline", className: "h-11 sm:h-9" })}>
              <ArrowLeft />
              Back to notes
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
