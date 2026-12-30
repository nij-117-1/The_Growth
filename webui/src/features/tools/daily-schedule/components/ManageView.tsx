// src/features/tools/daily-schedule/components/ManageView.tsx
/** Manage tab: add, edit, archive, restore, and delete scheduled tasks. */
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
import type { Habit } from "../types";
import { HabitForm, type HabitDraft } from "./HabitForm";

export function ManageView({ store, startAdding = false, draft: startDraft }: { store: HabitStore; startAdding?: boolean; draft?: HabitDraft }) {
  const [adding, setAdding] = useState(startAdding);
  const [draft, setDraft] = useState<HabitDraft | undefined>(startDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const full = store.habits.length >= MAX_HABITS;
  const active = sortByTime(store.habits.filter((habit) => habit.archivedAt === null));
  const archived = store.habits.filter((habit) => habit.archivedAt !== null);

  return (
    <div className="space-y-6">
      {adding ? (
        <HabitForm
          draft={draft}
          onSave={(input) => {
            store.addHabit(input);
            setAdding(false);
            setDraft(undefined);
          }}
          onCancel={() => {
            setAdding(false);
            setDraft(undefined);
          }}
        />
      ) : (
        <Button
          type="button"
          onClick={() => {
            setDraft(undefined);
            setAdding(true);
          }}
          disabled={full}
          className="h-11 md:h-8"
        >
          <Plus />
          {full ? `Limit of ${MAX_HABITS} tasks reached` : "Add a task"}
        </Button>
      )}

      <section aria-labelledby="active-habits" className="space-y-3">
        <h2 id="active-habits" className="text-base font-semibold">Active</h2>
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active tasks. Add one above, for example “Drink water” or “Read 10 pages”.</p>
        ) : (
          <ul className="space-y-3">
            {active.map((habit) => (
              <HabitItem
                key={habit.id}
                habit={habit}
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
          <h2 id="archived-habits" className="text-base font-semibold">Archived</h2>
          <p className="text-sm text-muted-foreground">Archived tasks keep their history and are hidden from Today and new metrics.</p>
          <ul className="space-y-3">
            {archived.map((habit) => (
              <HabitItem
                key={habit.id}
                habit={habit}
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
  );
}

function HabitItem({
  habit,
  editing,
  onEdit,
  onSave,
  onArchive,
  onDelete,
}: {
  habit: Habit;
  editing: boolean;
  onEdit: () => void;
  onSave: (input: HabitInput) => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const isArchived = habit.archivedAt !== null;
  const tracking = habit.target === null ? "Yes / no" : `Target ${habit.target}${habit.unit ? ` ${habit.unit}` : ""}`;

  if (editing) {
    return (
      <li>
        <HabitForm initial={habit} onSave={onSave} onCancel={onEdit} />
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
              {habit.time ? formatTime(habit.time) : "Any time"} · {describeFrequency(habit)} · {tracking}
            </p>
          </div>
          {!isArchived ? (
            <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`Edit ${habit.name}`} onClick={onEdit}>
              <Pencil />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 md:size-8"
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
        <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`Delete ${name}`}>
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
