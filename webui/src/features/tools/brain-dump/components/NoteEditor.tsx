"use client";
// Note editor: title and text, the #tags found in them, pin, delete, and save.
// Ported from the RN NoteEditForm and useNoteEditor hook. Delete asks for confirmation first, as the RN Alert did.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pin, Save, SearchX, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { deleteNoteAction, getNoteAction, togglePinAction, updateNoteAction } from "../actions";
import { extractTags } from "../lib/notes";
import type { Note } from "../types";

export function NoteEditor({ id }: { id: string }) {
  const router = useRouter();
  const [note, setNote] = useState<Note | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    getNoteAction(id).then((result) => {
      if (!active) return;
      setNote(result.ok ? result.data : null);
      if (!result.ok) toast.error(result.error);
    });
    return () => {
      active = false;
    };
  }, [id]);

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
    if (!window.confirm("Delete this note? It cannot be recovered.")) return;
    const result = await deleteNoteAction(note.id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    onDeleted();
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <h1 className="sr-only">Edit note</h1>
      <div className="flex items-center justify-between gap-2">
        <Link href="/tools/brain-dump" className={buttonVariants({ variant: "ghost" })}>
          <ArrowLeft />
          Notes
        </Link>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => void togglePin()}
            aria-label={pinned ? "Unpin note" : "Pin note"}
            aria-pressed={pinned}
            className={pinned ? "size-11 text-primary sm:size-8" : "size-11 sm:size-8"}
          >
            <Pin fill={pinned ? "currentColor" : "none"} />
          </Button>
          <Button type="button" variant="ghost" size="icon" onClick={() => void remove()} aria-label="Delete note" className="text-destructive size-11 sm:size-8">
            <Trash2 />
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="bd-title">Title (optional)</Label>
            <Input className="h-11 md:h-8"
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
            <Textarea
              id="bd-body"
              className="min-h-56"
              placeholder="Write it all down."
              value={body}
              onChange={(event) => {
                setBody(event.target.value);
                setError(null);
              }}
              disabled={pending}
            />
          </div>
          {tags.length > 0 ? <p className="text-sm text-muted-foreground">{tags.map((tag) => `#${tag}`).join("  ")}</p> : null}
        </CardContent>
      </Card>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div>
        <Button type="button" onClick={() => void save()} disabled={!dirty || pending}>
          <Save />
          {pending ? "Saving…" : "Save note"}
        </Button>
      </div>
    </div>
  );
}
