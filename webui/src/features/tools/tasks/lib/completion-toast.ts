// src/features/tools/tasks/lib/completion-toast.ts
/**
 * Shows an Undo toast after a one-off task is completed, so a mis-tap is easy to reverse.
 * Repeating tasks are skipped: they move to their next occurrence rather than closing, and
 * reopening them would not undo that move.
 */
import { toast } from "sonner";
import type { Task } from "../types";

export function toastCompleted(task: Task, undo: () => void): void {
  if (task.recurrence !== "none") return;
  toast.success(`Completed “${task.title}”`, {
    action: { label: "Undo", onClick: undo },
  });
}
