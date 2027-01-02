"use client";

/** The skill's view of Notes: only the notes in the skill's folder. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createSkillNote } from "../actions";

const SHOWN = 6;

export interface SkillNote {
  path: string;
  title: string;
}

const noteHref = (path: string) => `/personal/notes?${new URLSearchParams({ note: path })}`;

export function NotesBox({
  subjectId,
  skillName,
  notes,
  create = createSkillNote,
}: {
  subjectId: string;
  skillName: string;
  notes: SkillNote[] | null;
  /** Where the note is made. Dashboard v2 keeps its skills elsewhere, so it passes its own. */
  create?: typeof createSkillNote;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [pending, startTransition] = useTransition();

  function add() {
    if (!title.trim()) return;
    startTransition(async () => {
      const result = await create(subjectId, title);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      router.push(noteHref(result.path));
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-2">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} aria-label={`New note for ${skillName}`} placeholder="New note title" className="h-11 sm:h-9" />
        <Button type="submit" variant="outline" className="h-11 sm:h-9" disabled={pending || !title.trim()}>Write</Button>
      </form>
      {notes === null ? (
        <p role="alert" className="text-sm text-destructive">Notes could not be loaded. Reload to try again.</p>
      ) : notes.length === 0 ? (
        <p className="text-sm text-muted-foreground">No notes for this skill yet.</p>
      ) : (
        <ul>
          {notes.slice(0, SHOWN).map((note) => (
            <li key={note.path}>
              <Link href={noteHref(note.path)} className="flex min-h-11 items-center text-sm hover:underline sm:min-h-8">
                <span className="truncate">{note.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href="/personal/notes" className="mt-auto inline-flex min-h-11 items-center text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground sm:min-h-8">
        {notes && notes.length > SHOWN ? `${notes.length - SHOWN} more in Notes` : "Open Notes"}
      </Link>
    </div>
  );
}
