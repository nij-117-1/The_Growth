// src/features/dashboard/components/PendingTasksSection.tsx
/**
 * Dashboard card: the first few open tasks, in the same order as the Tasks page, with a link to
 * the full list. Server component. The data is loaded by the dashboard page for the signed-in user.
 */
import Link from "next/link";
import { ArrowRight, ListChecks } from "lucide-react";
import { formatDueDate, isOverdue, PRIORITY_LABELS } from "@/features/tools/tasks/lib/tasks";
import type { Task } from "@/features/tools/tasks/types";

interface PendingTasksSectionProps {
  items: Task[];
  openCount: number;
  today: string;
}

export function PendingTasksSection({ items, openCount, today }: PendingTasksSectionProps) {
  const hidden = openCount - items.length;

  return (
    <section aria-labelledby="pending-tasks-heading" className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="pending-tasks-heading" className="flex items-center gap-2 text-lg font-semibold">
          <ListChecks className="size-5 text-muted-foreground" aria-hidden="true" />
          Pending tasks
          <span className="text-sm font-normal text-muted-foreground">({openCount})</span>
        </h2>
        <Link
          href="/tasks"
          className="inline-flex min-h-11 items-center gap-1 rounded-md text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
        >
          Open tasks
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No pending tasks. Capture one in Tasks, for example “Call Ravi tomorrow p1”.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((task) => {
            const overdue = isOverdue(task, today);
            return (
              <li key={task.id} className="flex min-w-0 items-start justify-between gap-3 rounded-xl border border-border/70 px-3 py-2">
                <span className="min-w-0 flex-1 break-words text-sm font-medium leading-snug">{task.title}</span>
                <span className="flex shrink-0 flex-col items-end gap-1 text-xs text-muted-foreground">
                  <span title={PRIORITY_LABELS[task.priority]}>P{task.priority}</span>
                  {task.dueDate && (
                    <span className={overdue ? "font-medium text-destructive" : undefined}>
                      {formatDueDate(task.dueDate, today)}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {hidden > 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          and {hidden} more in{" "}
          <Link href="/tasks" className="font-medium text-primary underline-offset-4 hover:underline">
            Tasks
          </Link>
        </p>
      )}
    </section>
  );
}
