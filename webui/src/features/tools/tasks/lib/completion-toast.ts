// src/features/tools/tasks/lib/completion-toast.ts
/**
 * Confirms a completion with an Undo. A one-off task says it is completed. A repeating task
 * says when it comes back next, so the user is not left wondering why the box is still empty.
 */
import { toast } from "sonner";
import type { Task } from "../types";
import { formatDueDate } from "./tasks";

/** Undo toasts stay long enough to read and reach on a phone. */
export const UNDO_TOAST_MS = 8000;

export function toastCompleted(task: Task, after: Task, today: string, undo: () => void): void {
  if (task.recurrence !== "none") {
    const next = after.dueDate ? ` Next: ${formatDueDate(after.dueDate, today)}` : "";
    toast.success(`Done for this round.${next}`, { duration: UNDO_TOAST_MS, action: { label: "Undo", onClick: undo } });
    return;
  }
  toast.success(`Completed “${task.title}”`, { duration: UNDO_TOAST_MS, action: { label: "Undo", onClick: undo } });
}
