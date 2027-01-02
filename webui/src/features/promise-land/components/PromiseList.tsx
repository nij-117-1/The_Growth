// src/features/promise-land/components/PromiseList.tsx
/**
 * The user's goals and promises. Open items come first; finished items sit in a collapsed
 * section so the list stays short. Edit opens an inline form for one row. Delete takes two
 * taps and names the item; focus moves to the confirm button, then back to the trash button on Keep.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, CircleCheck, Circle, ListPlus, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDueDate } from "@/features/tools/tasks/lib/tasks";
import { completedLabel, KIND_LABELS, sortPromises } from "../lib/promises";
import type { PromiseItem, PromiseKind } from "../types";
import type { PromiseDraft } from "./PromiseForm";
import { PromiseEditForm } from "./PromiseEditForm";

type KindFilter = "all" | PromiseKind;

const FILTERS: KindFilter[] = ["all", "goal", "promise"];
const FILTER_LABELS: Record<KindFilter, string> = { all: "All", goal: "Goals", promise: "Promises" };

/** Shown greyed out in the empty list, so a new user sees what a finished list looks like. Not saved. */
const EXAMPLE_ROWS: { text: string; kind: PromiseKind }[] = [
  { text: "Read two chapters before bed", kind: "goal" },
  { text: "Send the thank-you note", kind: "promise" },
];

interface PromiseListProps {
  items: PromiseItem[];
  today: string;
  busyId: string | null;
  confirmDeleteId: string | null;
  editingId: string | null;
  editError: string | null;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onCancelDelete: () => void;
  onStartEdit: (id: string) => void;
  onSaveEdit: (id: string, draft: PromiseDraft) => void;
  onCancelEdit: () => void;
  onMakeTask: (item: PromiseItem) => void;
}

export function PromiseList(props: PromiseListProps) {
  const { items, today } = props;
  const [filter, setFilter] = useState<KindFilter>("all");
  const visible = filter === "all" ? items : items.filter((item) => item.kind === filter);
  const open = sortPromises(visible.filter((item) => !item.completed));
  const done = sortPromises(visible.filter((item) => item.completed));
  if (items.length === 0) {
    return (
      <section aria-labelledby="promise-list-heading" className="space-y-4 rounded-2xl border border-dashed border-border p-5 text-center">
        <div>
          <h2 id="promise-list-heading" className="font-semibold">
            Nothing here yet
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Your goals and promises will be listed here, the most urgent first.
          </p>
        </div>
        <div className="space-y-2 text-left" aria-hidden="true">
          {EXAMPLE_ROWS.map((row) => (
            <div key={row.text} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 opacity-70">
              <Circle className="size-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-medium">{row.text}</p>
                <Badge variant={row.kind === "promise" ? "secondary" : "outline"}>{KIND_LABELS[row.kind]}</Badge>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Examples only. Add your own above.</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="promise-list-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="promise-list-heading" className="text-base font-semibold">
          Your list
        </h2>
        <div role="group" aria-label="Filter by type" className="flex gap-1">
          {FILTERS.map((option) => (
            <Button
              key={option}
              type="button"
              size="sm"
              variant={filter === option ? "secondary" : "ghost"}
              aria-pressed={filter === option}
              className="min-h-11 sm:min-h-8"
              onClick={() => setFilter(option)}
            >
              {FILTER_LABELS[option]}
            </Button>
          ))}
        </div>
      </div>

      {open.length === 0 && done.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No {FILTER_LABELS[filter].toLowerCase()} yet. Choose “All” to see everything.
        </p>
      ) : open.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing open here. Add a new one when you are ready.</p>
      ) : (
        <ul className="space-y-2">
          {open.map((item) => (
            <PromiseRow key={item.id} item={item} today={today} {...rowProps(props, item.id)} />
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <details className="group rounded-xl border border-border bg-card">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-xl px-4 py-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            Done ({done.length})
            <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
          </summary>
          <ul className="space-y-2 border-t border-border p-3">
            {done.map((item) => (
              <PromiseRow key={item.id} item={item} today={today} {...rowProps(props, item.id)} />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

/** Per-row state and handlers, so each row gets only what it needs. */
function rowProps(props: PromiseListProps, id: string) {
  const editing = props.editingId === id;
  return {
    busy: props.busyId === id,
    confirmingDelete: props.confirmDeleteId === id,
    editing,
    editError: editing ? props.editError : null,
    onToggle: props.onToggle,
    onDelete: props.onDelete,
    onCancelDelete: props.onCancelDelete,
    onStartEdit: props.onStartEdit,
    onSaveEdit: props.onSaveEdit,
    onCancelEdit: props.onCancelEdit,
    onMakeTask: props.onMakeTask,
  };
}

interface PromiseRowProps {
  item: PromiseItem;
  today: string;
  busy: boolean;
  confirmingDelete: boolean;
  editing: boolean;
  editError: string | null;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onCancelDelete: () => void;
  onStartEdit: (id: string) => void;
  onSaveEdit: (id: string, draft: PromiseDraft) => void;
  onCancelEdit: () => void;
  onMakeTask: (item: PromiseItem) => void;
}

function PromiseRow({
  item,
  today,
  busy,
  confirmingDelete,
  editing,
  editError,
  onToggle,
  onDelete,
  onCancelDelete,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onMakeTask,
}: PromiseRowProps) {
  const overdue = !item.completed && item.dueDate !== null && item.dueDate < today;
  const trashRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const restoreDeleteFocusRef = useRef(false);
  const restoreEditFocusRef = useRef(false);

  useEffect(() => {
    if (confirmingDelete) {
      confirmRef.current?.focus();
    } else if (restoreDeleteFocusRef.current) {
      restoreDeleteFocusRef.current = false;
      trashRef.current?.focus();
    }
  }, [confirmingDelete]);

  // When an edit closes (saved or cancelled), focus returns to this row's Edit button.
  useEffect(() => {
    if (!editing && restoreEditFocusRef.current) {
      restoreEditFocusRef.current = false;
      editRef.current?.focus();
    }
  }, [editing]);

  if (editing) {
    return (
      <li className="rounded-xl border border-primary/40 bg-card p-3">
        <PromiseEditForm
          item={item}
          saving={busy}
          error={editError}
          onSave={(draft) => {
            restoreEditFocusRef.current = true;
            onSaveEdit(item.id, draft);
          }}
          onCancel={() => {
            restoreEditFocusRef.current = true;
            onCancelEdit();
          }}
        />
      </li>
    );
  }

  const shortText = item.text.length > 18 ? `${item.text.slice(0, 18)}…` : item.text;

  return (
    // Phones: checkbox and text on the first line, actions on a second line, right-aligned.
    // From sm: checkbox, text, actions in three columns on one line.
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 rounded-xl border border-border bg-card p-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
      <Button
        variant="ghost"
        size="icon"
        className="mt-0.5 size-11 shrink-0 sm:size-8"
        disabled={busy}
        aria-label={item.completed ? `Mark “${item.text}” as not done` : `Mark “${item.text}” as done`}
        onClick={() => onToggle(item.id)}
      >
        {item.completed ? (
          <CircleCheck className="text-primary" aria-hidden="true" />
        ) : (
          <Circle className="text-muted-foreground" aria-hidden="true" />
        )}
      </Button>

      <div className="min-w-0 space-y-1">
        <p className={item.completed ? "break-words text-sm text-muted-foreground line-through" : "break-words text-sm font-medium"}>
          {item.text}
        </p>
        {item.description ? (
          <p className="line-clamp-3 whitespace-pre-line break-words text-xs text-muted-foreground">{item.description}</p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant={item.kind === "promise" ? "secondary" : "outline"}>{KIND_LABELS[item.kind]}</Badge>
          {item.tag ? <Badge variant="outline">{item.tag}</Badge> : null}
          {item.completed && completedLabel(item) && <span>Done {completedLabel(item)}</span>}
          {item.dueDate && (
            <span className={overdue ? "font-medium text-destructive" : undefined}>
              {formatDueDate(item.dueDate, today)}
            </span>
          )}
        </div>
      </div>

      {confirmingDelete ? (
        <div className="col-span-2 flex shrink-0 items-center justify-end gap-1 sm:col-span-1 sm:col-start-3 sm:row-start-1">
          <Button
            ref={confirmRef}
            variant="destructive"
            size="sm"
            className="min-h-11 sm:min-h-7"
            disabled={busy}
            onClick={() => onDelete(item.id)}
          >
            Delete “{shortText}”
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="min-h-11 sm:min-h-7"
            onClick={() => {
              restoreDeleteFocusRef.current = true;
              onCancelDelete();
            }}
          >
            Keep
          </Button>
        </div>
      ) : (
        <div className="col-span-2 flex shrink-0 items-center justify-end sm:col-span-1 sm:col-start-3 sm:row-start-1">
          {item.completed ? null : (
            <Button
              variant="ghost"
              size="icon"
              className="size-11 shrink-0 text-muted-foreground hover:text-foreground sm:size-8"
              aria-label={`Make a task from “${item.text}”`}
              title="Make a task"
              onClick={() => onMakeTask(item)}
            >
              <ListPlus aria-hidden="true" />
            </Button>
          )}
          <Button
            ref={editRef}
            variant="ghost"
            size="icon"
            className="size-11 shrink-0 text-muted-foreground hover:text-foreground sm:size-8"
            disabled={busy}
            aria-label={`Edit “${item.text}”`}
            onClick={() => onStartEdit(item.id)}
          >
            <Pencil aria-hidden="true" />
          </Button>
          <Button
            ref={trashRef}
            variant="ghost"
            size="icon"
            className="size-11 shrink-0 text-muted-foreground hover:text-destructive sm:size-8"
            disabled={busy}
            aria-label={`Delete “${item.text}”`}
            onClick={() => onDelete(item.id)}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      )}
    </li>
  );
}
