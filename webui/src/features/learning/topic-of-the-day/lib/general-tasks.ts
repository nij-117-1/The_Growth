// src/features/learning/topic-of-the-day/lib/general-tasks.ts
/**
 * Mirrors Topic of the Day into the general Tasks list (/tasks). Each topic becomes one task, due on
 * the topic's date, so it shows in the Tasks "Today" view. Each task goes into its skill's project
 * (the one the skill dashboard reads), so it also shows in that skill's Tasks box. Completion follows
 * the topic. Other tasks are left exactly as stored. Server-only.
 */
import "server-only";
import { normalizeNamedItems } from "@/features/tools/tasks/lib/named-items";
import { withLock } from "@/features/tools/tasks/lib/lock";
import { normalizeTasks } from "@/features/tools/tasks/lib/tasks";
import type { Project, Task } from "@/features/tools/tasks/types";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { skillProjectId } from "@/features/skill-workspace/lib/board";
import type { SavedTopic } from "../types";

// Must match the namespace used by features/tools/tasks/actions.ts.
const TASKS_NAMESPACE = "tasks";
const TOPIC_TASK_PRIORITY = 3;

/** The task id for a topic. Fixed per topic, so a repeat add is a no-op. */
export function generalTaskIdFor(topicId: string): string {
  return `topic-of-the-day-${topicId}`;
}

/** Builds the task that mirrors one topic. Pure. */
export function generalTaskForTopic(topic: SavedTopic, broadName: string): Task {
  const stamp = new Date(topic.createdAt).toISOString();
  const focus = topic.focus ? ` Focus: ${topic.focus}.` : "";
  const completedAt = topic.doneAt !== undefined ? new Date(topic.doneAt).toISOString() : null;
  return {
    id: generalTaskIdFor(topic.id),
    title: topic.title || "Untitled topic",
    notes: `Topic of the day under ${broadName}.${focus} Study it today. Completing it here also marks the topic done.`,
    dueDate: topic.date,
    priority: TOPIC_TASK_PRIORITY,
    // The skill's project, so the skill dashboard's Tasks box lists it.
    projectId: topic.masterSubjectId ? skillProjectId(topic.masterSubjectId) : null,
    labelIds: [],
    subtasks: [],
    recurrence: "none",
    reminderAt: null,
    completed: completedAt !== null,
    completedAt,
    createdAt: stamp,
    updatedAt: stamp,
    topicId: topic.id,
  };
}

interface StoredDocument {
  base: Record<string, unknown>;
  tasks: Task[];
  projects: Project[];
}

/** Reads the stored document, changes it, and writes it back. Fields this code does not own are kept. */
async function changeDocument(
  username: string,
  change: (doc: StoredDocument) => StoredDocument,
): Promise<void> {
  await withLock(username, async () => {
    const raw = await readUserData<unknown>(username, TASKS_NAMESPACE, {});
    const base = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
    const next = change({
      base,
      tasks: normalizeTasks(base.tasks),
      projects: normalizeNamedItems<Project>(base.projects),
    });
    await writeUserData(username, TASKS_NAMESPACE, { ...next.base, tasks: next.tasks, projects: next.projects });
  });
}

/**
 * Adds the topic's task to the general Tasks list. If it is already there, only its project is
 * refreshed, so tasks added before the skill project existed move into it. The skill's project is
 * created when missing, named after the master subject.
 */
export async function addTopicToGeneralTasks(
  username: string,
  topic: SavedTopic,
  broadName: string,
  subjectName: string,
): Promise<void> {
  const task = generalTaskForTopic(topic, broadName);
  await changeDocument(username, (doc) => {
    let projects = doc.projects;
    if (task.projectId && !projects.some((project) => project.id === task.projectId)) {
      projects = [...projects, { id: task.projectId, name: subjectName || "Skill", createdAt: task.createdAt }];
    }
    const exists = doc.tasks.some((item) => item.id === task.id);
    const tasks = exists
      ? doc.tasks.map((item) => (item.id === task.id ? { ...item, projectId: task.projectId } : item))
      : [...doc.tasks, task];
    return { ...doc, tasks, projects };
  });
}

/** Completes or reopens the topic's task so both lists show the same status. */
export async function setTopicGeneralTaskDone(username: string, topicId: string, done: boolean): Promise<void> {
  const id = generalTaskIdFor(topicId);
  const stamp = new Date().toISOString();
  await changeDocument(username, (doc) => ({
    ...doc,
    tasks: doc.tasks.map((item) =>
      item.id === id ? { ...item, completed: done, completedAt: done ? stamp : null, updatedAt: stamp } : item,
    ),
  }));
}

/** Removes the tasks of deleted topics. */
export async function removeTopicGeneralTasks(username: string, topicIds: string[]): Promise<void> {
  const ids = new Set(topicIds.map(generalTaskIdFor));
  await changeDocument(username, (doc) => ({ ...doc, tasks: doc.tasks.filter((item) => !ids.has(item.id)) }));
}
