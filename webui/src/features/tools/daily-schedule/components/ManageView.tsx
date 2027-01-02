// src/features/tools/daily-schedule/components/ManageView.tsx
/**
 * Manage: add, edit, archive, restore, and delete scheduled tasks.
 * Desktop: the add form sits on the left, always open, and the task list on the right.
 * Phone: the list comes first; the form opens from "Add a task".
 */

// Adopted design (design-lab, 2027-01-03). Differs on purpose: two columns on desktop, with the add form always open on the left and the task list on the right; the form is hidden behind a button only on phones.
"use client";

import Link from "next/link";
import { useState } from "react";
import { ArchiveRestore, Archive, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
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
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { HabitInput, HabitStore } from "../hooks/useHabitStore";
import { COLOR_CLASSES, describeFrequency, formatTime, MAX_HABITS, sortByTime } from "../lib/habits";
import { resolveSectionId } from "../lib/sections";
import type { Habit, Section } from "../types";
import { HabitForm, type HabitDraft } from "./HabitForm";
import { SectionsEditor } from "./SectionsEditor";

export function ManageView({ store, startAdding = false, draft: startDraft }: { store: HabitStore; startAdding?: boolean; draft?: HabitDraft }) {
  const [adding, setAdding] = useState(startAdding);
  const [draft, setDraft] = useState<HabitDraft | undefined>(startDraft);
  /** Changing this remounts the add form, so it comes back blank after a save. */
  const [formKey, setFormKey] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const full = store.habits.length >= MAX_HABITS;
  const active = sortByTime(store.habits.filter((habit) => habit.archivedAt === null));
  const archived = store.habits.filter((habit) => habit.archivedAt !== null);

  function closeForm() {
    setAdding(false);
    setDraft(undefined);
    setFormKey((key) => key + 1);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
      <section aria-labelledby="new-task-heading" className="space-y-3 lg:sticky lg:top-4">
        <h2 id="new-task-heading" className="sr-only lg:not-sr-only lg:text-base lg:font-semibold">
          New task
        </h2>
        {!adding ? (
          <Button
            type="button"
            onClick={() => {
              setDraft(undefined);
              setAdding(true);
            }}
            disabled={full}
            className="h-11 w-full lg:hidden md:h-9 md:w-auto"
          >
            <Plus />
            {full ? `Limit of ${MAX_HABITS} tasks reached` : "Add a task"}
          </Button>
        ) : null}

        {full ? (
          <p role="status" className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
            You have {MAX_HABITS} tasks, the limit. Archive one to make room for another.
          </p>
        ) : (
          // Hidden on phones until "Add a task" is tapped; always open on desktop.
          <div className={cn(adding ? "block" : "hidden", "lg:block")}>
            <HabitForm
              key={formKey}
              draft={draft}
              sections={store.sections}
              autoFocus={adding}
              takenNames={active.map((habit) => habit.name)}
              onSave={(input) => {
                store.addHabit(input);
                closeForm();
              }}
              onCancel={closeForm}
            />
          </div>
        )}
      </section>

      <div className="min-w-0 space-y-6">
        <SectionsEditor sections={store.sections} onAdd={store.addSection} onRemove={store.removeSection} />

        <section aria-labelledby="active-habits" className="space-y-3">
          <h2 id="active-habits" className="text-base font-semibold">
            Active <span className="font-normal text-muted-foreground tabular-nums">({active.length})</span>
          </h2>
          {active.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active tasks yet. Add one, for example “Drink water” or “Read 10 pages”.</p>
          ) : (
            <ul className="space-y-3">
              {active.map((habit) => (
                <HabitItem
                  key={habit.id}
                  habit={habit}
                  sections={store.sections}
                  editing={editingId === habit.id}
                  onEdit={() => setEditingId(editingId === habit.id ? null : habit.id)}
                  onSave={(input) => {
                    store.updateHabit(habit.id, input);
                    setEditingId(null);
                  }}
                  onArchive={() => {
                    store.setArchived(habit.id, true);
                    toast(`Archived ${habit.name}. Its history is kept.`, {
                      action: { label: "Undo", onClick: () => store.setArchived(habit.id, false) },
                    });
                  }}
                  onDelete={() => store.removeOne(habit.id)}
                />
              ))}
            </ul>
          )}
        </section>

        {archived.length > 0 ? (
          <section aria-labelledby="archived-habits" className="space-y-3">
            <h2 id="archived-habits" className="text-base font-semibold">
              Archived <span className="font-normal text-muted-foreground tabular-nums">({archived.length})</span>
            </h2>
            <p className="text-sm text-muted-foreground">Archived tasks keep their history and are hidden from Today and new metrics.</p>
            <ul className="space-y-3">
              {archived.map((habit) => (
                <HabitItem
                  key={habit.id}
                  habit={habit}
                  sections={store.sections}
                  editing={false}
                  onEdit={() => undefined}
                  onSave={() => undefined}
                  onArchive={() => store.setArchived(habit.id, false)}
                  onDelete={() => store.removeOne(habit.id)}
                />
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}

function HabitItem({
  habit,
  sections,
  editing,
  onEdit,
  onSave,
  onArchive,
  onDelete,
}: {
  habit: Habit;
  sections: Section[];
  editing: boolean;
  onEdit: () => void;
  onSave: (input: HabitInput) => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const isArchived = habit.archivedAt !== null;
  const tracking = habit.target === null ? "Task" : `Counter to ${habit.target}${habit.unit ? ` ${habit.unit}` : ""}`;
  const sectionId = resolveSectionId(habit.sectionId ?? null, sections);
  const sectionName = sections.find((section) => section.id === sectionId)?.name ?? "Anytime";

  if (editing) {
    return (
      <li>
        <HabitForm initial={habit} sections={sections} onSave={onSave} onCancel={onEdit} />
      </li>
    );
  }

  return (
    <li>
      <Card>
        <CardContent className="flex items-center gap-3">
          <span className={cn("size-3 shrink-0 rounded-full", COLOR_CLASSES[habit.color].bar)} aria-hidden />
          <div className="min-w-0 flex-1">
            <Link
              href={`/tasks/daily-schedule/${habit.id}`}
              className="block truncate rounded-sm font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {habit.name}
            </Link>
            <p className="text-sm text-muted-foreground">
              {sectionName} · {habit.time ? formatTime(habit.time) : "Any time"} · {describeFrequency(habit)} · {tracking}
            </p>
          </div>
          {!isArchived ? (
            <Button type="button" variant="ghost" size="icon" className="size-11 md:size-9" aria-label={`Edit ${habit.name}`} onClick={onEdit}>
              <Pencil />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 md:size-9"
            aria-label={isArchived ? `Restore ${habit.name}` : `Archive ${habit.name}`}
            onClick={onArchive}
          >
            {isArchived ? <ArchiveRestore /> : <Archive />}
          </Button>
          <DeleteHabit name={habit.name} onConfirm={onDelete} />
        </CardContent>
      </Card>
    </li>
  );
}

function DeleteHabit({ name, onConfirm }: { name: string; onConfirm: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="size-11 md:size-9" aria-label={`Delete ${name}`}>
          <Trash2 className="text-destructive" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {name}?</AlertDialogTitle>
          <AlertDialogDescription>Its streaks and history will be removed. Archiving keeps them instead.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
