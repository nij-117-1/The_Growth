"use client";

// src/features/notes/components/EmptyState.tsx
/** Shown when no note is open: what Notes is for, and ways to start. */
import { CalendarDays, FilePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NOTE_TEMPLATES, type NoteTemplate } from "../lib/templates";

interface EmptyStateProps {
  hasNotes: boolean;
  busy: boolean;
  onNewNote: () => void;
  onToday: () => void;
  onTemplate: (template: NoteTemplate) => void;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: on phones the start screen takes its own height (no clipped box), so every template and the note list below it can be reached; each template shows a real example line.
export function EmptyState({ hasNotes, busy, onNewNote, onToday, onTemplate }: EmptyStateProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 overflow-auto rounded-lg border border-dashed p-4 text-center max-lg:flex-none sm:p-6">
      <div className="max-w-md space-y-1">
        <h2 className="text-lg font-semibold">{hasNotes ? "What’s on your mind?" : "Write your first note"}</h2>
        <p className="text-sm text-muted-foreground">
          Get it out of your head now and find it again later. Notes save as you type, and are plain Markdown files you
          can export at any time.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" className="min-h-11 sm:min-h-9" disabled={busy} onClick={onNewNote}>
          <FilePlus aria-hidden="true" className="h-4 w-4" />
          New note
        </Button>
        <Button type="button" variant="outline" className="min-h-11 sm:min-h-9" disabled={busy} onClick={onToday}>
          <CalendarDays aria-hidden="true" className="h-4 w-4" />
          Today’s journal
        </Button>
      </div>
      <div className="w-full max-w-xl space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Or start from</h3>
        <ul className="grid gap-2 sm:grid-cols-3">
          {NOTE_TEMPLATES.map((template) => (
            <li key={template.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => onTemplate(template)}
                className="flex h-full min-h-11 w-full flex-col items-stretch justify-start rounded-lg border bg-card p-3 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                <span className="block text-sm font-medium">{template.name}</span>
                <span className="block text-xs text-muted-foreground">{template.hint}</span>
                <span className="mt-2 block border-t pt-2 text-xs text-muted-foreground">
                  <span className="font-medium">Example: </span>
                  {template.example}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
