// src/features/tools/tasks/components/TaskRow.tsx
/** One task in the list. The checkbox completes it; the title opens the editor. */
"use client";

import { Flag, NotebookPen, Repeat } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { formatDueDate, isOverdue, PRIORITY_LABELS, subtaskProgress } from "../lib/tasks";
import type { Task } from "../types";

interface TaskRowProps {
  task: Task;
  today: string;
  projectName: string | null;
  labelNames: string[];
  onOpen: () => void;
  onToggle: () => void;
}

export function TaskRow({ task, today, projectName, labelNames, onOpen, onToggle }: TaskRowProps) {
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
    <div className="flex items-start gap-4 px-4 py-3.5">
      <Checkbox
        className="relative mt-1 after:absolute after:-inset-3.5 after:content-['']"
        checked={task.completed}
        onCheckedChange={onToggle}
        aria-label={task.completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
      />
      <button type="button" onClick={onOpen} className="min-h-8 min-w-0 flex-1 space-y-1 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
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
        <Flag
          aria-label={`Priority ${PRIORITY_LABELS[task.priority]}`}
          className={cn("mt-1 size-4 shrink-0", urgent ? "text-destructive" : "text-muted-foreground")}
          fill={urgent ? "currentColor" : "none"}
        />
      ) : null}
    </div>
  );
}
