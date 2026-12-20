// src/features/promise-land/lib/promises.ts
/**
 * Pure Promise Land logic: normalising stored data, sorting, completion, and the random draw.
 * No I/O here, so it can run on the server and in the browser, and it is easy to test.
 */
import { newId } from "@/features/tools/tasks/lib/ids";
import type { PromiseItem, PromiseKind } from "../types";

export const KIND_LABELS: Record<PromiseKind, string> = {
  goal: "Goal",
  promise: "Promise",
};

/** The user-data file (DATA_DIR/user-data/<username>/promise-land.json). */
export const PROMISE_NAMESPACE = "promise-land";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TEXT_LENGTH = 300;

export function createPromise(input: {
  text: string;
  kind: PromiseKind;
  dueDate: string | null;
  now?: Date;
}): PromiseItem {
  const now = input.now ?? new Date();
  const stamp = now.toISOString();
  return {
    id: newId(now.getTime()),
    text: input.text.trim().slice(0, MAX_TEXT_LENGTH),
    kind: input.kind,
    dueDate: input.dueDate,
    completed: false,
    completedAt: null,
    createdAt: stamp,
    updatedAt: stamp,
  };
}

/** Repairs or drops stored entries that are not usable. */
export function normalizePromises(value: unknown): PromiseItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry): PromiseItem[] => {
    if (!entry || typeof entry !== "object") return [];
    const raw = entry as Partial<PromiseItem>;
    if (typeof raw.id !== "string" || typeof raw.text !== "string" || !raw.text.trim()) return [];
    const createdAt = typeof raw.createdAt === "string" ? raw.createdAt : new Date(0).toISOString();
    return [
      {
        id: raw.id,
        text: raw.text.trim().slice(0, MAX_TEXT_LENGTH),
        kind: raw.kind === "promise" ? "promise" : "goal",
        dueDate: typeof raw.dueDate === "string" && DATE_PATTERN.test(raw.dueDate) ? raw.dueDate : null,
        completed: raw.completed === true,
        completedAt: typeof raw.completedAt === "string" ? raw.completedAt : null,
        createdAt,
        updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : createdAt,
      },
    ];
  });
}

/** Open items first, then by due date (no date last), then by creation time. */
export function sortPromises(items: PromiseItem[]): PromiseItem[] {
  return [...items].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (a.dueDate !== b.dueDate) {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate < b.dueDate ? -1 : 1;
    }
    return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
  });
}

export interface PromiseEdit {
  text: string;
  kind: PromiseKind;
  dueDate: string | null;
}

/** Applies an edit to one item. Completion state and creation time are kept. */
export function applyPromiseEdit(item: PromiseItem, edit: PromiseEdit, now: Date = new Date()): PromiseItem {
  return {
    ...item,
    text: edit.text.trim().slice(0, MAX_TEXT_LENGTH),
    kind: edit.kind,
    dueDate: edit.dueDate,
    updatedAt: now.toISOString(),
  };
}

export interface DueSummary {
  /** Open items whose due date is before today, earliest first. */
  overdue: PromiseItem[];
  /** Open items due today. */
  dueToday: PromiseItem[];
}

/** Splits open, dated items into overdue and due today. Dates compare as YYYY-MM-DD strings. */
export function summarizeDue(items: PromiseItem[], today: string): DueSummary {
  const dated = items.filter((item) => !item.completed && item.dueDate !== null);
  const overdue = dated
    .filter((item) => (item.dueDate as string) < today)
    .sort((a, b) => ((a.dueDate as string) < (b.dueDate as string) ? -1 : 1));
  const dueToday = dated.filter((item) => item.dueDate === today);
  return { overdue, dueToday };
}

export function toggleComplete(item: PromiseItem, now: Date = new Date()): PromiseItem {
  const stamp = now.toISOString();
  return item.completed
    ? { ...item, completed: false, completedAt: null, updatedAt: stamp }
    : { ...item, completed: true, completedAt: stamp, updatedAt: stamp };
}

/**
 * Picks one open item at random. The random source is injectable so tests can make it
 * deterministic. Returns null when nothing is open.
 */
export function drawRandomOpen(
  items: PromiseItem[],
  random: () => number = Math.random,
): PromiseItem | null {
  const open = items.filter((item) => !item.completed);
  if (open.length === 0) return null;
  const index = Math.min(open.length - 1, Math.floor(random() * open.length));
  return open[index];
}
