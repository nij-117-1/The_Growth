/**
 * A skill's project in the Tasks app. Each skill has one project, with the id skillProjectId(skillId)
 * and the skill's name, so its tasks are the tasks in that project. Server only: it writes the same
 * tasks document as the Tasks app, under the same per-user lock.
 */
import "server-only";
import { skillProjectId } from "@/features/skill-workspace/lib/board";
import { normalizeNamedItems } from "@/features/tools/tasks/lib/named-items";
import { withLock } from "@/features/tools/tasks/lib/lock";
import { applyTaskOp } from "@/features/tools/tasks/lib/task-ops";
import { normalizeTasks } from "@/features/tools/tasks/lib/tasks";
import type { Label, Project, TaskDocument } from "@/features/tools/tasks/types";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";

const NAMESPACE = "tasks";

function asDocument(value: unknown): TaskDocument {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    tasks: normalizeTasks(raw.tasks),
    projects: normalizeNamedItems<Project>(raw.projects),
    labels: normalizeNamedItems<Label>(raw.labels),
  };
}

/**
 * Makes sure the skill has its project, named as the skill. Safe to call again: it changes nothing
 * when the project already has that name. Returns the project id.
 */
export async function ensureSkillProject(username: string, skillId: string, skillName: string): Promise<string> {
  const id = skillProjectId(skillId);
  const name = skillName.trim();
  await withLock(username, async () => {
    const doc = asDocument(await readUserData<unknown>(username, NAMESPACE, {}));
    const existing = doc.projects.find((project) => project.id === id);
    if (existing?.name === name) return;
    const next = applyTaskOp(doc, {
      type: "projectSave",
      project: { id, name, createdAt: existing?.createdAt ?? new Date().toISOString() },
    });
    await writeUserData(username, NAMESPACE, next);
  });
  return id;
}

/** How many open tasks are in this skill's project. Reads only. */
export async function countOpenSkillTasks(username: string, skillId: string): Promise<number> {
  const id = skillProjectId(skillId);
  const doc = asDocument(await readUserData<unknown>(username, NAMESPACE, {}));
  return doc.tasks.filter((task) => task.projectId === id && !task.completed).length;
}
