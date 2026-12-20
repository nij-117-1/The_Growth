// src/features/tools/tasks/components/TaskRow.tsx
/**
 * One task in the list. The checkbox completes it (or selects it in select mode); the title
 * opens the editor; the menu moves the task to a date or deletes it.
 */
"use client";

import { Flag, MoreHorizontal, NotebookPen, Repeat, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { formatDueDate, isOverdue, PRIORITY_LABELS, subtaskProgress } from "../lib/tasks";
import type { Task } from "../types";

interface TaskRowProps {
  task: Task;
  today: string;
  projectName: string | null;
  labelNames: string[];
  selecting: boolean;
  selected: boolean;
  scheduleOptions: { value: string; label: string }[];
  onOpen: () => void;
  onToggle: () => void;
  onSelect: () => void;
  onReschedule: (dueDate: string | null) => void;
  onDelete: () => void;
}

export function TaskRow({
  task,
  today,
  projectName,
  labelNames,
  selecting,
  selected,
  scheduleOptions,
  onOpen,
  onToggle,
  onSelect,
  onReschedule,
  onDelete,
}: TaskRowProps) {
  const overdue = isOverdue(task, today);
  const progress = subtaskProgress(task);
  const urgent = !task.completed && task.priority === 1;
  const flagged = !task.completed && task.priority <= 3;
  const meta = [
    task.dueDate ? formatDueDate(task.dueDate, today) : null,
    projectName,
    progress.total > 0 ? `${progress.done}/${progress.total} subtasks` : null,
    ...labelNames.map((name) => `@${name}`),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className={cn("flex scroll-mt-32 items-start gap-3 px-4 py-3.5", selected && "bg-muted/60")}>
      {selecting ? (
        <Checkbox
          className="relative mt-1 after:absolute after:-inset-3.5 after:content-['']"
          checked={selected}
          onCheckedChange={onSelect}
          aria-label={`Select ${task.title}`}
        />
      ) : (
        <Checkbox
          className="relative mt-1 after:absolute after:-inset-3.5 after:content-['']"
          checked={task.completed}
          onCheckedChange={onToggle}
          aria-label={task.completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
        />
      )}
      <button
        type="button"
        onClick={selecting ? onSelect : onOpen}
        className="min-h-11 min-w-0 flex-1 space-y-1 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-8"
      >
        <span
          className={cn(
            "line-clamp-2 block text-sm font-semibold",
            task.completed ? "text-muted-foreground line-through" : "text-foreground"
          )}
        >
          {task.title}
        </span>
        {meta || task.recurrence !== "none" ? (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {task.recurrence !== "none" ? <Repeat className="size-3 shrink-0" aria-label="Repeats" /> : null}
            {meta ? <span className={cn(overdue && "text-destructive")}>{meta}</span> : null}
          </span>
        ) : null}
        {task.source ? (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <NotebookPen className="size-3 shrink-0" aria-hidden="true" />
            From note: {task.source.path.replace(/\.md$/i, "")}
          </span>
        ) : null}
      </button>
      {flagged ? (
        <>
          <span className="sr-only">{PRIORITY_LABELS[task.priority]}</span>
          <Flag
            aria-hidden="true"
            className={cn("mt-1 size-4 shrink-0", urgent ? "text-destructive" : "text-muted-foreground")}
            fill={urgent ? "currentColor" : "none"}
          />
        </>
      ) : null}
      {selecting ? null : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon" className="-mt-2 size-11 shrink-0 md:size-8" aria-label={`Actions for ${task.title}`}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {task.completed ? null : (
              <>
                <DropdownMenuLabel>Move to</DropdownMenuLabel>
                {scheduleOptions.map((option) => (
                  <DropdownMenuItem key={option.value} onSelect={() => onReschedule(option.value === "none" ? null : option.value)}>
                    {option.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem variant="destructive" onSelect={onDelete}>
              <Trash2 />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
