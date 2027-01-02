"use client";

/**
 * Board: the open tasks in four columns by when they are due. Four columns side by side on
 * desktop, stacked on phones. A card opens its task; the box completes it (with Undo, as in the list).
 */
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { boardColumns } from "../lib/views";
import { formatDueDate } from "../lib/tasks";
import type { Task } from "../types";

interface BoardViewProps {
  tasks: Task[];
  today: string;
  onOpen: (id: string) => void;
  onToggle: (task: Task) => void;
}

export function BoardView({ tasks, today, onOpen, onToggle }: BoardViewProps) {
  const columns = boardColumns(tasks, today);
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-4" aria-label="Tasks by due date">
      {columns.map((column) => (
        <section key={column.id} aria-labelledby={`board-${column.id}`} className="flex min-w-0 flex-col gap-2 rounded-lg bg-muted/40 p-2">
          <h2 id={`board-${column.id}`} className="flex items-center justify-between px-1 text-sm font-semibold">
            {column.label}
            <span className="text-xs font-normal text-muted-foreground tabular-nums">{column.tasks.length}</span>
          </h2>
          {column.tasks.length === 0 ? (
            <p className="px-1 py-2 text-xs text-muted-foreground">Nothing here.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {column.tasks.map((task) => (
                <li key={task.id} className="flex items-start gap-2 rounded-md border border-border bg-card p-2">
                  <Checkbox
                    checked={false}
                    onCheckedChange={() => onToggle(task)}
                    aria-label={`Complete ${task.title}`}
                    className="mt-2.5 size-5 shrink-0"
                  />
                  <button
                    type="button"
                    onClick={() => onOpen(task.id)}
                    className={cn(
                      "min-w-0 flex-1 rounded-sm py-1.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      "min-h-11 md:min-h-9",
                    )}
                  >
                    <span className="block break-words">{task.title}</span>
                    {task.dueDate && <span className="block text-xs text-muted-foreground">{formatDueDate(task.dueDate, today)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
