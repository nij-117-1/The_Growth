// src/features/learning/learning-tasks/lib/learning-tasks.ts
/**
 * Rules for Learning Tasks: the saved list, the saved generator draft, and how generated tasks
 * join the list. Stored JSON is not trusted, so every value is read through a normaliser.
 */
import { CURRENT_LEVELS } from "./options";
import { isRecord, listOf, numberOf, textOf } from "./text";
import type { GuideTask, GuideTaskResult } from "../types";
import type { AppendResult, LearningTask, TaskContext, TaskFormValues } from "../types";


export const TASK_FORM_DEFAULTS: TaskFormValues = {
  subject: "",
  goal: "",
  currentLevel: "Beginner",
  count: 3,
  instructions: "",
};

const HISTORY_LIMIT = 2000;
const TASK_COUNT_MAX = 10;

function textOr(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function normalizeGuideTask(raw: unknown): GuideTask | null {
  if (!isRecord(raw)) return null;
  const title = textOf(raw.title).trim();
  const description = textOf(raw.description).trim();
  if (!title && !description) return null;
  return {
    title: title || "Untitled task",
    description,
    difficulty: textOf(raw.difficulty).trim(),
    learningOutcomes: listOf(raw.learningOutcomes)
      .map((item) => textOf(item).trim())
      .filter((item) => item !== ""),
    estimatedHours: numberOf(raw.estimatedHours),
  };
}

export function normalizeList(raw: unknown): LearningTask[] {
  return listOf(raw).flatMap((item) => {
    if (!isRecord(item)) return [];
    const task = normalizeGuideTask(item);
    const id = textOf(item.id);
    if (!task || !id) return [];
    const masterSubjectId = textOf(item.masterSubjectId);
    return [{ ...task, id, done: item.done === true, addedAt: textOf(item.addedAt), ...(masterSubjectId ? { masterSubjectId } : {}) }];
  });
}

export function normalizeDraft(raw: unknown): { form: TaskFormValues; batch: GuideTaskResult | null } {
  const saved = isRecord(raw) && isRecord(raw.form) ? raw.form : {};
  const level = textOr(saved.currentLevel, TASK_FORM_DEFAULTS.currentLevel);
  const count = numberOf(saved.count);
  const form: TaskFormValues = {
    subject: textOr(saved.subject, TASK_FORM_DEFAULTS.subject),
    goal: textOr(saved.goal, TASK_FORM_DEFAULTS.goal),
    currentLevel: (CURRENT_LEVELS as readonly string[]).includes(level) ? level : TASK_FORM_DEFAULTS.currentLevel,
    count: count === null ? TASK_FORM_DEFAULTS.count : Math.min(Math.max(Math.round(count), 1), TASK_COUNT_MAX),
    instructions: textOr(saved.instructions, TASK_FORM_DEFAULTS.instructions),
  };

  const rawBatch = isRecord(raw) ? raw.batch : null;
  const batch: GuideTaskResult | null = isRecord(rawBatch)
    ? {
        mentorFeedback: textOf(rawBatch.mentorFeedback),
        tasks: listOf(rawBatch.tasks).flatMap((item) => {
          const task = normalizeGuideTask(item);
          return task ? [task] : [];
        }),
      }
    : null;

  return { form, batch: batch && batch.tasks.length > 0 ? batch : null };
}

/** Every title already on the list, one per line, so the AI does not suggest them again. */
export function listHistory(tasks: LearningTask[], max = HISTORY_LIMIT): string {
  const titles = tasks.map((task) => task.title);
  let text = titles.join("\n");
  while (text.length > max && titles.length > 0) {
    titles.shift();
    text = titles.join("\n");
  }
  return text;
}

function keyOf(title: string): string {
  return title.trim().toLowerCase();
}

/** Adds generated tasks to the end of the list. A title already on the list is skipped. */
export function appendTasks(list: LearningTask[], candidates: GuideTask[], ctx: TaskContext): AppendResult {
  const seen = new Set(list.map((task) => keyOf(task.title)));
  const fresh: LearningTask[] = [];
  let skipped = 0;
  for (const candidate of candidates) {
    const key = keyOf(candidate.title);
    if (seen.has(key)) {
      skipped += 1;
      continue;
    }
    seen.add(key);
    fresh.push({ ...candidate, id: ctx.newId(), done: false, addedAt: ctx.now });
  }
  return { tasks: [...list, ...fresh], added: fresh.length, skipped };
}

/** The generated tasks the user ticked, in their original order. */
export function pickTasks(tasks: GuideTask[], selected: boolean[]): GuideTask[] {
  return tasks.filter((_, index) => selected[index] === true);
}

export function toggleTask(list: LearningTask[], id: string): LearningTask[] {
  return list.map((task) => (task.id === id ? { ...task, done: !task.done } : task));
}

export function removeTask(list: LearningTask[], id: string): LearningTask[] {
  return list.filter((task) => task.id !== id);
}

export const TASK_TITLE_MAX = 200;

/** Returns a message when the title cannot be saved for this task, or null when it can. */
export function validateTaskTitle(title: string, list: LearningTask[], id: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return "Task name can't be empty.";
  if (trimmed.length > TASK_TITLE_MAX) return `Task name must be ${TASK_TITLE_MAX} characters or fewer.`;
  const key = keyOf(trimmed);
  if (list.some((task) => task.id !== id && keyOf(task.title) === key)) {
    return "Another task on your list already has this name.";
  }
  return null;
}

export function renameTask(list: LearningTask[], id: string, title: string): LearningTask[] {
  const next = title.trim();
  return list.map((task) => (task.id === id ? { ...task, title: next } : task));
}

/**
 * Moves one task up (-1) or down (+1) past its neighbour. Hidden ids (a delete still waiting for
 * undo) are skipped, so the move looks like one step on screen. Returns the same list at an edge.
 */
export function moveTask(list: LearningTask[], id: string, direction: -1 | 1, hiddenIds: ReadonlySet<string> = new Set()): LearningTask[] {
  const visible = list.flatMap((task, index) => (hiddenIds.has(task.id) ? [] : [{ index }]));
  const position = visible.findIndex((slot) => list[slot.index].id === id);
  if (position < 0) return list;
  const neighbour = visible[position + direction];
  if (!neighbour) return list;
  const from = visible[position].index;
  const next = [...list];
  [next[from], next[neighbour.index]] = [next[neighbour.index], next[from]];
  return next;
}

/** How the list is shown. "saved" keeps the stored order, which is also the order reordering edits. */
export type TaskSortMode = "saved" | "open-first" | "newest";

/** Returns a sorted copy for display. The stored order is not changed. */
export function sortTasks(list: LearningTask[], mode: TaskSortMode): LearningTask[] {
  if (mode === "saved") return list;
  if (mode === "open-first") return [...list].sort((a, b) => Number(a.done) - Number(b.done));
  return [...list].sort((a, b) => {
    const left = addedTime(a);
    const right = addedTime(b);
    if (left === right) return 0;
    return left < right ? 1 : -1;
  });
}

/** Tasks with no usable added date sort last when newest first. */
function addedTime(task: LearningTask): number {
  const time = Date.parse(task.addedAt);
  return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time;
}

/** A readable added date such as "20 Dec 2026", or null when the stored value is missing or invalid. */
export function formatAddedDate(addedAt: string): string | null {
  const time = Date.parse(addedAt);
  if (Number.isNaN(time)) return null;
  return new Date(time).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function describeAppend(added: number, skipped: number): string {
  if (added === 0) return "Those tasks are already in your list.";
  const addedText = `Added ${added} task${added === 1 ? "" : "s"} to your list.`;
  if (skipped === 0) return addedText;
  return `${addedText} ${skipped} ${skipped === 1 ? "was" : "were"} already there.`;
}
