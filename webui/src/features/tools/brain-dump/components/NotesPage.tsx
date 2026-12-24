"use client";
// Notes list: search, filter by #tag, pin, and open a note. Reloads on mount, so notes changed on other pages appear.
// Ported from the RN NotesList, NoteRow, and notes index page.

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { NotebookPen, Pin } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { listNotesAction, togglePinAction } from "../actions";
import { allTags, displayTitle, filterNotes, formatUpdated, noteTags, previewText } from "../lib/notes";
import type { Note } from "../types";
import { QuickCapture } from "./QuickCapture";

export function NotesPage({ owner }: { owner: string }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    listNotesAction()
      .catch(() => ({ ok: false as const, error: "Check your connection and try again." }))
      .then((result) => {
        if (!active) return;
        if (result.ok) {
          setError(null);
          // A note captured while the list was loading may not be in the reply yet.
          setNotes((prev) => [...prev.filter((note) => !result.data.some((item) => item.id === note.id)), ...result.data]);
        } else {
          setError(result.error);
        }
        setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const tags = useMemo(() => allTags(notes), [notes]);
  const activeTag = tag && tags.includes(tag) ? tag : null;
  const visible = useMemo(() => filterNotes(notes, { query, tag: activeTag }), [notes, query, activeTag]);
  const searching = query.trim() !== "" || activeTag !== null;

  async function togglePin(id: string) {
    const result = await togglePinAction(id).catch(() => ({ ok: false as const, error: "Could not pin the note. Try again." }));
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    const updated = result.data;
    setNotes((prev) => prev.map((note) => (note.id === id ? updated : note)));
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Brain Dump &amp; Notes</h1>
        <p className={notes.length > 0 ? "text-sm text-muted-foreground max-sm:hidden" : "text-sm text-muted-foreground"}>
          Get it out of your head: type anything, save it, and sort it out later. Add #tags to group ideas.
        </p>
      </header>

      <QuickCapture
        owner={owner}
        autoFocus
        onSaved={(note) => {
          setNotes((prev) => [note, ...prev]);
          // Clear filters so the new note is visible.
          setQuery("");
          setTag(null);
        }}
      />

      {notes.length > 0 ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor="bd-search">Search your notes</Label>
          <VoiceInput
            className="h-11 md:h-8"
            id="bd-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. groceries, #work"
            maxLength={200}
          />
        </div>
      ) : null}

      {tags.length > 0 ? (
        <div
          className="flex flex-wrap gap-2 max-sm:-mx-4 max-sm:-my-1 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-4 max-sm:py-1 max-sm:[&>*]:shrink-0"
          role="group"
          aria-label="Filter by tag"
        >
          <Button
            type="button"
            className="h-11 sm:h-8"
            variant={activeTag === null ? "default" : "outline"}
            aria-pressed={activeTag === null}
            onClick={() => setTag(null)}
          >
            All notes
          </Button>
          {tags.map((value) => (
            <Button
              key={value}
              type="button"
              className="h-11 sm:h-8"
              variant={activeTag === value ? "default" : "outline"}
              aria-pressed={activeTag === value}
              onClick={() => setTag(value)}
            >
              #{value}
            </Button>
          ))}
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
          <p>Could not load your notes. {error}</p>
          <Button
            type="button"
            variant="outline"
            className="h-11 text-foreground sm:h-8"
            onClick={() => {
              setError(null);
              setLoaded(false);
              setAttempt((value) => value + 1);
            }}
          >
            Try again
          </Button>
        </div>
      ) : null}

      {!loaded ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading notes…
        </p>
      ) : null}

      {loaded && !error && notes.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-6 text-center">
          <NotebookPen className="size-6 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">No notes yet</p>
          <p className="text-sm text-muted-foreground">
            Try &quot;Call the bank about the card #admin&quot;. Messy is fine.
          </p>
        </div>
      ) : null}

      {loaded && !error && notes.length > 0 && visible.length === 0 ? (
        <div aria-live="polite" className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <p>{searching ? "No notes match this search." : "No notes to show."}</p>
          {searching ? (
            <Button
              type="button"
              variant="outline"
              className="h-11 text-foreground sm:h-8"
              onClick={() => {
                setQuery("");
                setTag(null);
              }}
            >
              Clear search and filters
            </Button>
          ) : null}
        </div>
      ) : null}

      <ul className="grid gap-3 max-lg:grid-cols-1">
        {visible.map((note) => (
          <NoteRow key={note.id} note={note} onTogglePin={() => void togglePin(note.id)} />
        ))}
      </ul>
    </div>
  );
}

function NoteRow({ note, onTogglePin }: { note: Note; onTogglePin: () => void }) {
  const title = displayTitle(note);
  const preview = previewText(note);
  const meta = [note.pinned ? "Pinned" : null, formatUpdated(note.updatedAt), ...noteTags(note).map((item) => `#${item}`)]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className="flex min-w-0 items-start gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-muted">
      <Link
        href={`/tools/brain-dump/${note.id}`}
        className="flex min-w-0 flex-1 flex-col gap-1 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        aria-label={`Open note ${title}`}
      >
        <span className="truncate font-semibold max-sm:line-clamp-2 max-sm:break-words max-sm:whitespace-normal">{title}</span>
        {preview ? <span className="line-clamp-2 text-sm break-words text-muted-foreground">{preview}</span> : null}
        {meta ? <span className="truncate text-xs text-muted-foreground">{meta}</span> : null}
      </Link>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onTogglePin}
        aria-label={`Pin note ${title}`}
        aria-pressed={note.pinned}
        className={note.pinned ? "size-11 text-primary sm:size-8" : "size-11 text-muted-foreground sm:size-8"}
      >
        <Pin fill={note.pinned ? "currentColor" : "none"} />
      </Button>
    </li>
  );
}
