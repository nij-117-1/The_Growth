/** What the quick-add box will save: the user's picks, then the typed text, then the list's defaults. Pure. */
import type { Recurrence, Task, TaskPriority } from "../types";
import { dateKey } from "./dates";
import type { QuickAddResult } from "./quick-add";
import { createTask } from "./tasks";

/** A missing key means "not picked". Null is a pick: no date, or no project. */
export interface TaskPicks {
  dueDate?: string | null;
  priority?: TaskPriority;
  projectId?: string | null;
  labelIds?: string[];
  recurrence?: Recurrence;
}

export interface TaskFields {
  dueDate: string | null;
  priority: TaskPriority;
  projectId: string | null;
  labelIds: string[];
  recurrence: Recurrence;
}

export function resolveFields(parsed: QuickAddResult, picks: TaskPicks, defaults: TaskPicks, now: Date): TaskFields {
  const recurrence = picks.recurrence ?? parsed.recurrence ?? defaults.recurrence ?? "none";
  const dueDate = picks.dueDate !== undefined ? picks.dueDate : (parsed.dueDate ?? defaults.dueDate ?? null);
  return {
    // A repeat needs a start day.
    dueDate: dueDate ?? (recurrence === "none" ? null : dateKey(now)),
    priority: picks.priority ?? parsed.priority ?? defaults.priority ?? 4,
    projectId: picks.projectId !== undefined ? picks.projectId : (parsed.projectId ?? defaults.projectId ?? null),
    labelIds: picks.labelIds ?? [...new Set([...(defaults.labelIds ?? []), ...parsed.labelIds])],
    recurrence,
  };
}

export function buildQuickTask(title: string, fields: TaskFields, now: Date): Task {
  const { labelIds, recurrence, ...rest } = fields;
  return { ...createTask({ title, now, ...rest }), labelIds, recurrence };
}
