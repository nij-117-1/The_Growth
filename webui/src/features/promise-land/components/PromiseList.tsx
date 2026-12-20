// src/features/promise-land/components/PromiseList.tsx
/**
 * The user's goals and promises. Open items come first; finished items sit in a collapsed
 * section so the list stays short. Delete takes two taps and names the item.
 */
"use client";

import { CircleCheck, Circle, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDueDate } from "@/features/tools/tasks/lib/tasks";
import { KIND_LABELS, sortPromises } from "../lib/promises";
import type { PromiseItem } from "../types";

interface PromiseListProps {
  items: PromiseItem[];
  today: string;
  busyId: string | null;
  confirmDeleteId: string | null;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onCancelDelete: () => void;
}

export function PromiseList({
  items,
  today,
  busyId,
  confirmDeleteId,
  onToggle,
  onDelete,
  onCancelDelete,
}: PromiseListProps) {
  const open = sortPromises(items.filter((item) => !item.completed));
  const done = sortPromises(items.filter((item) => item.completed));

  if (items.length === 0) {
    return (
      <section aria-labelledby="promise-list-heading" className="rounded-2xl border border-dashed border-border p-6 text-center">
        <h2 id="promise-list-heading" className="font-semibold">
          Nothing here yet
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Try “Walk 20 minutes after lunch” as a goal, or “Send the report by Friday” as a promise.
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="promise-list-heading" className="space-y-4">
      <h2 id="promise-list-heading" className="text-base font-semibold">
        Your list <span className="font-normal text-muted-foreground">({open.length} open)</span>
      </h2>

      {open.length === 0 ? (
        <p className="text-sm text-muted-foreground">Everything is done. Add a new goal when you are ready.</p>
      ) : (
        <ul className="space-y-2">
          {open.map((item) => (
            <PromiseRow
              key={item.id}
              item={item}
              today={today}
              busy={busyId === item.id}
              confirmingDelete={confirmDeleteId === item.id}
              onToggle={onToggle}
              onDelete={onDelete}
              onCancelDelete={onCancelDelete}
            />
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <details className="group rounded-xl border border-border bg-card">
          <summary className="cursor-pointer list-none rounded-xl px-4 py-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Done ({done.length})
          </summary>
          <ul className="space-y-2 border-t border-border p-3">
            {done.map((item) => (
              <PromiseRow
                key={item.id}
                item={item}
                today={today}
                busy={busyId === item.id}
                confirmingDelete={confirmDeleteId === item.id}
                onToggle={onToggle}
                onDelete={onDelete}
                onCancelDelete={onCancelDelete}
              />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

interface PromiseRowProps {
  item: PromiseItem;
  today: string;
  busy: boolean;
  confirmingDelete: boolean;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onCancelDelete: () => void;
}

function PromiseRow({ item, today, busy, confirmingDelete, onToggle, onDelete, onCancelDelete }: PromiseRowProps) {
  const overdue = !item.completed && item.dueDate !== null && item.dueDate < today;

  return (
    <li className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
      <Button
        variant="ghost"
        size="icon"
        className="mt-0.5 size-11 shrink-0 sm:size-8"
        disabled={busy}
        aria-label={item.completed ? `Mark “${item.text}” as not done` : `Mark “${item.text}” as done`}
        onClick={() => onToggle(item.id)}
      >
        {item.completed ? (
          <CircleCheck className="text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        ) : (
          <Circle className="text-muted-foreground" aria-hidden="true" />
        )}
      </Button>

      <div className="min-w-0 flex-1 space-y-1">
        <p className={item.completed ? "break-words text-sm text-muted-foreground line-through" : "break-words text-sm font-medium"}>
          {item.text}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant={item.kind === "promise" ? "secondary" : "outline"}>{KIND_LABELS[item.kind]}</Badge>
          {item.dueDate && (
            <span className={overdue ? "font-medium text-destructive" : undefined}>
              {formatDueDate(item.dueDate, today)}
            </span>
          )}
        </div>
      </div>

      {confirmingDelete ? (
        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="destructive"
            size="sm"
            className="min-h-11 sm:min-h-7"
            disabled={busy}
            onClick={() => onDelete(item.id)}
          >
            Delete “{item.text.length > 18 ? `${item.text.slice(0, 18)}…` : item.text}”
          </Button>
          <Button variant="ghost" size="sm" className="min-h-11 sm:min-h-7" onClick={onCancelDelete}>
            Keep
          </Button>
        </div>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          className="size-11 shrink-0 text-muted-foreground hover:text-destructive sm:size-8"
          disabled={busy}
          aria-label={`Delete “${item.text}”`}
          onClick={() => onDelete(item.id)}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      )}
    </li>
  );
}
