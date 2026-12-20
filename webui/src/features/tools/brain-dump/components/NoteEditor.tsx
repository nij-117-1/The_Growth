"use client";
// Note editor: title and text, the #tags found in them, pin, delete, and save.
// Ported from the RN NoteEditForm and useNoteEditor hook. Delete asks for confirmation first, as the RN Alert did.

import { useEffect, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pin, Save, SearchX, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { deleteNoteAction, getNoteAction, togglePinAction, updateNoteAction } from "../actions";
import { displayTitle, extractTags } from "../lib/notes";
import type { Note } from "../types";

/** Matches BODY_MAX in actions.ts. Longer text is cut on the server, so the editor stops it here and says so. */
const BODY_MAX_LENGTH = 20000;
const BODY_WARN_AT = 18000;

export function NoteEditor({ id }: { id: string }) {
  const router = useRouter();
  const [note, setNote] = useState<Note | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getNoteAction(id).then((result) => {
      if (!active) return;
      if (result.ok) {
        setLoadError(null);
        setNote(result.data);
      } else {
        setLoadError(result.error);
      }
    });
    return () => {
      active = false;
    };
  }, [id, attempt]);

  if (loadError) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center">
        <p role="alert" className="font-medium text-destructive">
          Could not open this note.
        </p>
        <p className="text-sm text-muted-foreground">{loadError}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            className="h-11 sm:h-9"
            onClick={() => {
              setLoadError(null);
              setAttempt((value) => value + 1);
            }}
          >
            Try again
          </Button>
          <Link href="/tools/brain-dump" className={buttonVariants({ variant: "outline", className: "h-11 sm:h-9" })}>
            Back to notes
          </Link>
        </div>
      </div>
    );
  }

  if (note === undefined) {
    return <p className="text-sm text-muted-foreground">Loading note…</p>;
  }

  if (note === null) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center">
        <SearchX className="size-8 text-muted-foreground" />
        <p className="font-medium">Note not found</p>
        <p className="text-sm text-muted-foreground">It may have been deleted. Go back to the list.</p>
        <Link href="/tools/brain-dump" className={buttonVariants({ variant: "outline" })}>
          Back to notes
        </Link>
      </div>
    );
  }

  return <NoteEditorForm key={note.id} note={note} onDeleted={() => router.push("/tools/brain-dump")} />;
}

function NoteEditorForm({ note, onDeleted }: { note: Note; onDeleted: () => void }) {
  const [title, setTitle] = useState(note.title);
  const [body, setBody] = useState(note.body);
  const [saved, setSaved] = useState({ title: note.title, body: note.body });
  const [pinned, setPinned] = useState(note.pinned);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const dirty = title !== saved.title || body !== saved.body;
  const tags = extractTags(`${title}\n${body}`);

  // Warn before the tab closes or reloads while there are unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [dirty]);

  function confirmLeaving(event: MouseEvent<HTMLAnchorElement>) {
    if (dirty && !window.confirm("Leave this note? Your unsaved changes will be lost.")) {
      event.preventDefault();
    }
  }

  async function save() {
    const nextTitle = title.trim();
    const nextBody = body.trim();
    if (!nextTitle && !nextBody) {
      setError("A note needs a title or some text.");
      return;
    }
    setPending(true);
    setError(null);
    const result = await updateNoteAction(note.id, { title: nextTitle, body: nextBody });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setTitle(nextTitle);
    setBody(nextBody);
    setSaved({ title: nextTitle, body: nextBody });
    toast.success("Note saved.");
  }

  async function togglePin() {
    const result = await togglePinAction(note.id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setPinned(result.data.pinned);
  }

  async function remove() {
    if (!window.confirm(`Delete "${displayTitle(note)}"? It cannot be recovered.`)) return;
    const result = await deleteNoteAction(note.id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    onDeleted();
  }

  return (
    <div
      className="mx-auto flex w-full max-w-3xl flex-col gap-6"
      onKeyDown={(event) => {
        // Ctrl+S or Cmd+S saves, as in a document editor.
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
          event.preventDefault();
          if (dirty && !pending) void save();
        }
      }}
    >
      <h1 className="sr-only">Edit note</h1>
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/tools/brain-dump"
          onClick={confirmLeaving}
          className={buttonVariants({ variant: "ghost", className: "h-11 sm:h-8" })}
        >
          <ArrowLeft />
          Notes
        </Link>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => void togglePin()}
          aria-label="Pin note"
          aria-pressed={pinned}
          className={pinned ? "size-11 text-primary sm:size-8" : "size-11 sm:size-8"}
        >
          <Pin fill={pinned ? "currentColor" : "none"} />
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="bd-title">Title (optional)</Label>
            <VoiceInput className="h-11 md:h-8"
              id="bd-title"
              placeholder="e.g. Call the bank"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setError(null);
              }}
              disabled={pending}
              maxLength={200}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="bd-body">Note</Label>
            <VoiceTextarea
              id="bd-body"
              className="min-h-56"
              placeholder="Write it all down."
              value={body}
              onChange={(event) => {
                setBody(event.target.value);
                setError(null);
              }}
              disabled={pending}
              maxLength={BODY_MAX_LENGTH}
            />
            {body.length >= BODY_WARN_AT ? (
              <p className="text-xs text-muted-foreground">
                {body.length.toLocaleString()} of {BODY_MAX_LENGTH.toLocaleString()} characters used
              </p>
            ) : null}
          </div>
          {tags.length > 0 ? <p className="text-sm text-muted-foreground">{tags.map((tag) => `#${tag}`).join("  ")}</p> : null}
        </CardContent>
      </Card>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t bg-background py-3 sm:static sm:border-0 sm:bg-transparent sm:py-0">
        <Button type="button" variant="ghost" className="h-11 text-destructive sm:h-9" onClick={() => void remove()}>
          <Trash2 />
          Delete note
        </Button>
        <div className="flex items-center gap-3">
          <p role="status" className="text-sm text-muted-foreground">
            {pending ? "Saving…" : dirty ? "Unsaved changes" : "All changes saved"}
          </p>
          <Button type="button" className="h-11 sm:h-9" onClick={() => void save()} disabled={!dirty || pending}>
            <Save />
            Save note
          </Button>
        </div>
      </div>
    </div>
  );
}
