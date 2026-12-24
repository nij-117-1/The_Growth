"use client";
// Note editor: title and text, the #tags found in them, pin, and delete. Changes save themselves.
// Delete asks for confirmation first.

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pin, SearchX, Trash2 } from "lucide-react";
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
const SAVE_DELAY_MS = 800;
const OFFLINE = { ok: false as const, error: "Could not reach the server. Your text is still here." };

type SaveStatus = "saved" | "unsaved" | "saving" | "failed";

export function NoteEditor({ id }: { id: string }) {
  const router = useRouter();
  const [note, setNote] = useState<Note | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getNoteAction(id)
      .catch(() => ({ ok: false as const, error: "Check your connection and try again." }))
      .then((result) => {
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
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Loading note…
      </p>
    );
  }

  if (note === null) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center">
        <SearchX className="size-8 text-muted-foreground" />
        <p className="font-medium">Note not found</p>
        <p className="text-sm text-muted-foreground">It may have been deleted. Go back to the list.</p>
        <Link href="/tools/brain-dump" className={buttonVariants({ variant: "outline", className: "max-sm:h-11" })}>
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
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [pinned, setPinned] = useState(note.pinned);
  const [error, setError] = useState<string | null>(null);

  const latest = useRef({ title: note.title, body: note.body });
  const saved = useRef({ title: note.title.trim(), body: note.body.trim() });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deleted = useRef(false);

  const empty = !title.trim() && !body.trim();
  const tags = extractTags(`${title}\n${body}`);

  /** Saves the newest text if it differs from the stored text. An emptied note keeps its last saved version. */
  const persist = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (deleted.current) return;
    const next = { title: latest.current.title.trim(), body: latest.current.body.trim() };
    if (next.title === saved.current.title && next.body === saved.current.body) {
      setStatus("saved");
      return;
    }
    if (!next.title && !next.body) return;
    setStatus("saving");
    const result = await updateNoteAction(note.id, next).catch(() => OFFLINE);
    if (!result.ok) {
      setStatus("failed");
      setError(result.error);
      return;
    }
    saved.current = next;
    setError(null);
    const current = latest.current;
    setStatus(current.title.trim() === next.title && current.body.trim() === next.body ? "saved" : "unsaved");
  }, [note.id]);

  function change(patch: Partial<{ title: string; body: string }>) {
    latest.current = { ...latest.current, ...patch };
    setTitle(latest.current.title);
    setBody(latest.current.body);
    setStatus("unsaved");
    setError(null);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void persist(), SAVE_DELAY_MS);
  }

  // Save anything still waiting when the editor closes.
  useEffect(() => () => void persist(), [persist]);

  // Warn before the tab closes or reloads while there are unsaved edits.
  useEffect(() => {
    if (status === "saved") return;
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [status]);

  function confirmLeaving(event: MouseEvent<HTMLAnchorElement>) {
    if (status === "failed" && !window.confirm("This note could not be saved. Leave and lose the latest changes?")) {
      event.preventDefault();
    }
  }

  async function togglePin() {
    const result = await togglePinAction(note.id).catch(() => OFFLINE);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setPinned(result.data.pinned);
  }

  async function remove() {
    if (!window.confirm(`Delete "${displayTitle({ ...note, title, body })}"? It cannot be recovered.`)) return;
    deleted.current = true;
    const result = await deleteNoteAction(note.id).catch(() => OFFLINE);
    if (!result.ok) {
      deleted.current = false;
      toast.error(result.error);
      return;
    }
    onDeleted();
  }

  return (
    <div
      className="mx-auto flex w-full max-w-3xl flex-col gap-6"
      onKeyDown={(event) => {
        // Ctrl+S or Cmd+S saves at once, for people who press it out of habit.
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
          event.preventDefault();
          void persist();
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
              placeholder="Leave empty to use the first line"
              value={title}
              onChange={(event) => change({ title: event.target.value })}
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
              onChange={(event) => change({ body: event.target.value })}
              aria-invalid={empty}
              aria-describedby={empty ? "bd-empty" : undefined}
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

      {empty ? (
        <p id="bd-empty" role="alert" className="text-sm text-destructive">
          A note needs a title or some text. The last saved version is kept until you type something.
        </p>
      ) : null}
      {error ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
          <p>Not saved. {error}</p>
          <Button type="button" variant="outline" className="h-11 text-foreground sm:h-8" onClick={() => void persist()}>
            Try again
          </Button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="ghost" className="h-11 text-destructive sm:h-9" onClick={() => void remove()}>
          <Trash2 />
          Delete note
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {status === "saving" ? "Saving…" : status === "saved" ? "All changes saved" : "Not saved yet"}
        </p>
      </div>
    </div>
  );
}
