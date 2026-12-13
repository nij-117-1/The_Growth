// src/features/tools/tasks/hooks/useReminderSync.ts
/**
 * Fires each task reminder once when its time passes. Runs while the page is
 * open. Reminders that passed before the page loaded are not replayed.
 */
"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { showReminderNotification } from "../lib/notifications";
import type { Task } from "../types";

function keyFor(task: Task): string {
  return `${task.id}|${task.reminderAt}`;
}

export function useReminderSync(tasks: Task[], loaded: boolean) {
  const fired = useRef<Set<string>>(new Set());
  const seeded = useRef(false);

  useEffect(() => {
    if (!loaded) return;
    const now = Date.now();

    if (!seeded.current) {
      seeded.current = true;
      for (const task of tasks) {
        if (task.reminderAt && Date.parse(task.reminderAt) <= now) fired.current.add(keyFor(task));
      }
    }

    const check = () => {
      const current = Date.now();
      for (const task of tasks) {
        if (task.completed || !task.reminderAt) continue;
        if (Date.parse(task.reminderAt) > current) continue;
        const key = keyFor(task);
        if (fired.current.has(key)) continue;
        fired.current.add(key);
        toast.message("Task reminder", { description: task.title });
        showReminderNotification(task.title);
      }
    };

    check();
    const timer = window.setInterval(check, 15_000);
    return () => window.clearInterval(timer);
  }, [tasks, loaded]);
}
