// src/features/tools/daily-schedule/components/SectionsEditor.tsx
/** Add and remove the parts of the day (Morning, Afternoon, or your own). Shown on Manage. */
"use client";

import { useId, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_SECTIONS, SECTION_NAME_MAX } from "../lib/sections";
import type { Section } from "../types";

interface SectionsEditorProps {
  sections: Section[];
  onAdd: (name: string) => void;
  onRemove: (id: string) => void;
}

export function SectionsEditor({ sections, onAdd, onRemove }: SectionsEditorProps) {
  const id = useId();
  const [name, setName] = useState("");
  const trimmed = name.trim();
  const taken = sections.some((section) => section.name.toLowerCase() === trimmed.toLowerCase());
  const full = sections.length >= MAX_SECTIONS;
  const error = taken ? "You already have a section with this name." : full ? `You can have up to ${MAX_SECTIONS} sections.` : null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmed || taken || full) return;
    onAdd(trimmed);
    setName("");
  }

  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-3 rounded-xl border bg-card p-4">
      <div className="space-y-1">
        <h2 id={`${id}-heading`} className="text-base font-semibold">
          Sections
        </h2>
        <p className="text-sm text-muted-foreground">
          Parts of the day that group your tasks on Today. Removing one moves its tasks to Anytime.
        </p>
      </div>

      <ul className="flex flex-wrap gap-2" aria-label="Your sections">
        {sections.map((section) => (
          <li key={section.id} className="flex items-center gap-1 rounded-full border bg-background pl-3">
            <span className="text-sm">{section.name}</span>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="ghost" size="icon" className="size-11 rounded-full md:size-9" aria-label={`Remove section ${section.name}`}>
                  <Trash2 className="text-muted-foreground" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Remove {section.name}?</AlertDialogTitle>
                  <AlertDialogDescription>Its tasks are kept and move to Anytime. Nothing else changes.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => onRemove(section.id)}>Remove section</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </li>
        ))}
        {sections.length === 0 ? <li className="text-sm text-muted-foreground">No sections. Every task shows under Anytime.</li> : null}
      </ul>

      <form onSubmit={submit} noValidate className="space-y-1">
        <div className="flex gap-2">
          <Input
            aria-label="New section name"
            value={name}
            maxLength={SECTION_NAME_MAX}
            placeholder="e.g. Bedtime"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(event) => setName(event.target.value)}
            className="h-11 md:h-9"
          />
          <Button type="submit" variant="outline" disabled={!trimmed || taken || full} className="h-11 shrink-0 md:h-9">
            <Plus />
            Add section
          </Button>
        </div>
        {error ? (
          <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </form>
    </section>
  );
}
