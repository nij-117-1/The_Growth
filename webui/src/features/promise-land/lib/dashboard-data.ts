// src/features/promise-land/lib/dashboard-data.ts
/**
 * Reads what the dashboard shows: the user's promises and goals, and their open tasks.
 * Server-only. Both reads are scoped to the username passed in, which the caller takes
 * from validateIdentity().
 */
import "server-only";
import { readUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeTasks, sortOpenTasks } from "@/features/tools/tasks/lib/tasks";
import type { Task } from "@/features/tools/tasks/types";
import { normalizePromises, PROMISE_NAMESPACE, sortPromises } from "./promises";
import type { PromiseItem } from "../types";

/** The tasks document namespace (see features/tools/tasks/actions.ts). */
const TASKS_NAMESPACE = "tasks";

export interface DashboardPromises {
  open: PromiseItem[];
  doneCount: number;
}

export interface DashboardTasks {
  /** The first few open tasks, in the same order the Tasks page uses. */
  items: Task[];
  /** Total open tasks, so the dashboard can say "and N more". */
  openCount: number;
}

export async function loadDashboardPromises(username: string): Promise<DashboardPromises> {
  const stored = await readUserData<{ items?: unknown }>(username, PROMISE_NAMESPACE, { items: [] });
  const all = normalizePromises(stored.items);
  return {
    open: sortPromises(all.filter((item) => !item.completed)),
    doneCount: all.filter((item) => item.completed).length,
  };
}

export async function loadDashboardTasks(username: string, limit: number): Promise<DashboardTasks> {
  const stored = await readUserData<{ tasks?: unknown }>(username, TASKS_NAMESPACE, {});
  const open = sortOpenTasks(normalizeTasks(stored.tasks).filter((task) => !task.completed));
  return { items: open.slice(0, limit), openCount: open.length };
}
