// src/features/tools/tasks/lib/task-ops.ts
/**
 * One change to the task document, as a small operation (add a task, patch a task,
 * remove a task, save a project or label). The browser applies each operation to its
 * own copy straight away, and sends the operations to the server, which applies them
 * to the stored copy under the user's lock. Because each operation names one record,
 * two open tabs no longer overwrite each other's whole document.
 *
 * Pure and shared by client and server, so both sides always agree.
 */
import { z } from "zod";
import type { Label, Project, Task, TaskDocument } from "../types";
import { normalizeNamedItems } from "./named-items";
import { normalizeTasks } from "./tasks";

export type TaskOp =
  | { type: "taskAdd"; task: Task }
  | { type: "taskPatch"; id: string; patch: Partial<Task> }
  | { type: "taskRemove"; id: string }
  | { type: "projectSave"; project: Project }
  | { type: "projectRemove"; id: string }
  | { type: "labelSave"; label: Label }
  | { type: "labelRemove"; id: string };

/** Largest number of operations sent in one request. */
export const MAX_OPS_PER_REQUEST = 100;

const Id = z.string().min(1).max(100);

/** The server checks the shape of each operation; the payloads are repaired by normalising them. */
export const TaskOpsSchema = z
  .array(
    z.discriminatedUnion("type", [
      z.object({ type: z.literal("taskAdd"), task: z.unknown() }),
      z.object({ type: z.literal("taskPatch"), id: Id, patch: z.record(z.string(), z.unknown()) }),
      z.object({ type: z.literal("taskRemove"), id: Id }),
      z.object({ type: z.literal("projectSave"), project: z.unknown() }),
      z.object({ type: z.literal("projectRemove"), id: Id }),
      z.object({ type: z.literal("labelSave"), label: z.unknown() }),
      z.object({ type: z.literal("labelRemove"), id: Id }),
    ]),
  )
  .max(MAX_OPS_PER_REQUEST);

/** Fields a patch must never change. */
const PROTECTED_FIELDS = ["id", "createdAt"] as const;

function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  const index = list.findIndex((entry) => entry.id === item.id);
  if (index === -1) return [...list, item];
  return list.map((entry, position) => (position === index ? item : entry));
}

/** Applies one operation. Returns the same object when nothing changed. */
export function applyTaskOp(doc: TaskDocument, op: TaskOp): TaskDocument {
  switch (op.type) {
    case "taskAdd": {
      const [task] = normalizeTasks([op.task]);
      if (!task) return doc;
      return { ...doc, tasks: [task, ...doc.tasks.filter((item) => item.id !== task.id)] };
    }
    case "taskPatch": {
      const existing = doc.tasks.find((item) => item.id === op.id);
      if (!existing) return doc;
      const safePatch: Record<string, unknown> = { ...op.patch };
      for (const field of PROTECTED_FIELDS) delete safePatch[field];
      const [next] = normalizeTasks([{ ...existing, ...safePatch }]);
      if (!next) return doc;
      return { ...doc, tasks: doc.tasks.map((item) => (item.id === op.id ? next : item)) };
    }
    case "taskRemove":
      return { ...doc, tasks: doc.tasks.filter((item) => item.id !== op.id) };
    case "projectSave": {
      const [project] = normalizeNamedItems<Project>([op.project]);
      if (!project) return doc;
      return { ...doc, projects: upsertById(doc.projects, project) };
    }
    case "projectRemove":
      return {
        ...doc,
        projects: doc.projects.filter((item) => item.id !== op.id),
        tasks: doc.tasks.map((task) => (task.projectId === op.id ? { ...task, projectId: null } : task)),
      };
    case "labelSave": {
      const [label] = normalizeNamedItems<Label>([op.label]);
      if (!label) return doc;
      return { ...doc, labels: upsertById(doc.labels, label) };
    }
    case "labelRemove":
      return {
        ...doc,
        labels: doc.labels.filter((item) => item.id !== op.id),
        tasks: doc.tasks.map((task) =>
          task.labelIds.includes(op.id) ? { ...task, labelIds: task.labelIds.filter((id) => id !== op.id) } : task,
        ),
      };
  }
}
