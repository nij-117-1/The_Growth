// src/features/tools/tasks/lib/note-sync.ts
/**
 * Pure two-way sync between to-do lines in a note and tasks.
 *
 * Each linked task remembers the line text and box state seen at the last sync
 * (`task.source`). That lets us tell which side changed:
 *  - the note box changed       -> the task is completed or reopened
 *  - only the task changed      -> the note box must change (returned as noteUpdates)
 *  - the note text changed      -> title, date, and priority are read again
 * Lines that disappear from a note never delete a task.
 */
import type { Task, TaskDocument } from "../types";
import { parseDateKey } from "./dates";
import { parseQuickAdd } from "./quick-add";
import { createTask, toggleTaskCompletion } from "./tasks";

export interface NoteTaskItem {
  key: string;
  text: string;
  checked: boolean;
}

export interface NoteTaskUpdate {
  key: string;
  checked: boolean;
}

export interface NoteSyncResult {
  doc: TaskDocument;
  /** Box changes the note still needs (a task was completed or reopened elsewhere). */
  noteUpdates: NoteTaskUpdate[];
  created: number;
  changed: boolean;
}

export function reconcileNoteTasks(
  doc: TaskDocument,
  path: string,
  items: NoteTaskItem[],
  today: string,
  now: Date = new Date(),
): NoteSyncResult {
  const todayDate = parseDateKey(today);
  const tasks = [...doc.tasks];
  const noteUpdates: NoteTaskUpdate[] = [];
  const fresh: Task[] = [];
  let changed = false;

  for (const item of items) {
    const parsed = parseQuickAdd(item.text, { today: todayDate, projects: doc.projects, labels: doc.labels });
    const index = tasks.findIndex((task) => task.source?.path === path && task.source.key === item.key);

    if (index === -1) {
      const task = createTask({
        title: parsed.title,
        dueDate: parsed.dueDate,
        priority: parsed.priority ?? 4,
        projectId: parsed.projectId,
        now,
      });
      task.labelIds = parsed.labelIds;
      task.source = { type: "note", path, key: item.key, text: item.text, checked: item.checked };
      if (item.checked) {
        task.completed = true;
        task.completedAt = now.toISOString();
      }
      fresh.push(task);
      continue;
    }

    const before = tasks[index];
    const source = before.source!;
    let task: Task = before;

    if (item.text !== source.text) {
      task = {
        ...task,
        title: parsed.title,
        dueDate: parsed.dueDate ?? task.dueDate,
        priority: parsed.priority ?? task.priority,
        projectId: parsed.projectId ?? task.projectId,
        labelIds: parsed.labelIds.length > 0 ? Array.from(new Set([...task.labelIds, ...parsed.labelIds])) : task.labelIds,
        updatedAt: now.toISOString(),
      };
    }

    let syncedChecked = source.checked;
    if (item.checked !== source.checked) {
      // The note box changed: follow it, unless the task already agrees.
      if (task.completed !== item.checked) task = toggleTaskCompletion(task, today, now);
      syncedChecked = task.completed;
      if (task.completed !== item.checked) noteUpdates.push({ key: item.key, checked: task.completed });
    } else if (task.completed !== item.checked) {
      // Only the task changed (for example it was completed in the Tasks app).
      noteUpdates.push({ key: item.key, checked: task.completed });
      syncedChecked = task.completed;
    }

    const nextSource = { ...source, text: item.text, checked: syncedChecked };
    if (task !== before || nextSource.text !== source.text || nextSource.checked !== source.checked) {
      tasks[index] = { ...task, source: nextSource };
      changed = true;
    }
  }

  if (fresh.length > 0) changed = true;
  return {
    doc: changed ? { ...doc, tasks: [...fresh, ...tasks] } : doc,
    noteUpdates,
    created: fresh.length,
    changed,
  };
}

/** After a note or folder moves, points linked tasks at the new path. */
export function retargetNoteSources(doc: TaskDocument, from: string, to: string): TaskDocument {
  let changed = false;
  const tasks = doc.tasks.map((task) => {
    const source = task.source;
    if (!source) return task;
    let path = source.path;
    if (path === from) path = to;
    else if (path.startsWith(`${from}/`)) path = `${to}${path.slice(from.length)}`;
    if (path === source.path) return task;
    changed = true;
    return { ...task, source: { ...source, path } };
  });
  return changed ? { ...doc, tasks } : doc;
}
