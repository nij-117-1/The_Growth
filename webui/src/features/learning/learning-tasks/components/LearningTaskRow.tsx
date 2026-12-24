// src/features/learning/learning-tasks/components/LearningTaskRow.tsx
/** One task on the list: tick it, edit its name, move it, open it for details, or remove it. */
"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { formatAddedDate, TASK_TITLE_MAX } from "../lib/learning-tasks";
import type { LearningTask } from "../types";
import { TaskDetails } from "./TaskDetails";

/** The inline name editor. The list page owns it, so the text survives a failed save. */
export interface TaskEditState {
  draft: string;
  error: string | null;
  saving: boolean;
}

interface LearningTaskRowProps {
  task: LearningTask;
  onToggle: () => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
  moveUpDisabled: boolean;
  moveDownDisabled: boolean;
  edit: TaskEditState | null;
  onStartEdit: () => void;
  onDraftChange: (text: string) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
}

export function LearningTaskRow({
  task,
  onToggle,
  onRemove,
  onMove,
  moveUpDisabled,
  moveDownDisabled,
  edit,
  onStartEdit,
  onDraftChange,
  onSaveEdit,
  onCancelEdit,
}: LearningTaskRowProps) {
  const editAfterClose = useRef(false);
  const [open, setOpen] = useState(false);
  const added = formatAddedDate(task.addedAt);

  if (edit) {
    return (
      <div className="space-y-2 rounded-lg border bg-card p-3">
        <label htmlFor={`edit-${task.id}`} className="text-xs font-medium text-muted-foreground">
          Task name
        </label>
        <Input
          id={`edit-${task.id}`}
          value={edit.draft}
          maxLength={TASK_TITLE_MAX}
          autoFocus
          disabled={edit.saving}
          aria-invalid={edit.error ? true : undefined}
          aria-describedby={edit.error ? `edit-${task.id}-error` : undefined}
          className="h-11 sm:h-11 md:h-8"
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onSaveEdit();
            } else if (event.key === "Escape") {
              event.preventDefault();
              onCancelEdit();
            }
          }}
        />
        {edit.error ? (
          <p id={`edit-${task.id}-error`} role="alert" className="text-xs text-destructive">
            {edit.error}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" className="h-11 sm:h-11 md:h-7" onClick={onSaveEdit} disabled={edit.saving}>
            {edit.saving ? "Saving…" : "Save"}
          </Button>
          <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-11 md:h-7" onClick={onCancelEdit} disabled={edit.saving}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="scroll-mt-64 overflow-hidden rounded-lg border bg-card sm:scroll-mt-48">
      {/* Phones: the actions live in one menu, so the title keeps the width and each row stays one block. */}
      <div className="flex flex-wrap items-center gap-x-2 px-2 py-1 max-md:flex-nowrap max-md:gap-x-1 max-md:px-1 sm:min-h-14 sm:flex-nowrap sm:py-0">
        <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
          <Checkbox
            checked={task.done}
            onCheckedChange={onToggle}
            aria-label={task.done ? `Mark "${task.title}" not done` : `Mark "${task.title}" done`}
          />
        </label>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={`${open ? "Collapse" : "Expand"} ${task.title}${added ? `, added ${added}` : ""}`}
          className="flex min-h-12 min-w-[calc(100%-3.5rem)] flex-1 items-center gap-2 rounded px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:min-w-0 sm:min-w-0"
        >
          <span className="min-w-0 flex-1">
            <span
              title={task.title}
              className={cn(
                "block text-sm font-semibold",
                task.done ? "text-muted-foreground line-through" : "text-foreground",
                !open && "sm:truncate max-md:line-clamp-2 max-md:whitespace-normal",
              )}
            >
              {task.title}
            </span>
            {added ? <span className="block text-xs text-muted-foreground">Added {added}</span> : null}
          </span>
          {open ? <ChevronUp className="size-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="size-4 shrink-0 text-muted-foreground" />}
        </button>
        <div className="ml-auto flex shrink-0 items-center max-md:hidden">
          <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" onClick={() => onMove(-1)} disabled={moveUpDisabled} aria-label={`Move "${task.title}" up`}>
            <ArrowUp className="text-muted-foreground" />
          </Button>
          <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" onClick={() => onMove(1)} disabled={moveDownDisabled} aria-label={`Move "${task.title}" down`}>
            <ArrowDown className="text-muted-foreground" />
          </Button>
          <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" onClick={onStartEdit} aria-label={`Edit "${task.title}"`}>
            <Pencil className="text-muted-foreground" />
          </Button>
          <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" onClick={onRemove} aria-label={`Delete "${task.title}"`}>
            <Trash2 className="text-muted-foreground" />
          </Button>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 md:hidden" aria-label={`Actions for "${task.title}"`}>
              <MoreVertical className="text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            onCloseAutoFocus={(event) => {
              // Editing starts after the menu has closed, or the menu would take the focus back.
              if (!editAfterClose.current) return;
              editAfterClose.current = false;
              event.preventDefault();
              onStartEdit();
            }}
          >
            <DropdownMenuItem className="min-h-11" onSelect={() => { editAfterClose.current = true; }}>
              <Pencil /> Edit name
            </DropdownMenuItem>
            <DropdownMenuItem className="min-h-11" onSelect={() => onMove(-1)} disabled={moveUpDisabled}>
              <ArrowUp /> Move up
            </DropdownMenuItem>
            <DropdownMenuItem className="min-h-11" onSelect={() => onMove(1)} disabled={moveDownDisabled}>
              <ArrowDown /> Move down
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="min-h-11" variant="destructive" onSelect={onRemove}>
              <Trash2 /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {open ? (
        <div className="border-t p-4">
          <TaskDetails task={task} />
        </div>
      ) : null}
    </div>
  );
}
