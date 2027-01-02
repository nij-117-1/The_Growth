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
export const MAX_DESCRIPTION_LENGTH = 1000;

const MAX_TAG_LENGTH = 60;

/** The label for a skill's goal, so it can be told apart from the other goals in Tasks. */
export function skillTag(skillName: string): string {
  return `Skill: ${skillName.trim()}`.slice(0, MAX_TAG_LENGTH);
}

export function createPromise(input: {
  text: string;
  description?: string;
  kind: PromiseKind;
  dueDate: string | null;
  skillId?: string | null;
  tag?: string | null;
  now?: Date;
}): PromiseItem {
  const now = input.now ?? new Date();
  const stamp = now.toISOString();
  return {
    id: newId(now.getTime()),
    text: input.text.trim().slice(0, MAX_TEXT_LENGTH),
    description: (input.description ?? "").trim().slice(0, MAX_DESCRIPTION_LENGTH),
    kind: input.kind,
    dueDate: input.dueDate,
    completed: false,
    completedAt: null,
    createdAt: stamp,
    updatedAt: stamp,
    ...(input.skillId ? { skillId: input.skillId, tag: input.tag ?? null } : {}),
  };
}

/**
 * Keeps one goal in Tasks for each skill goal. A new goal or a changed goal text makes it open
 * again. An empty goal removes the skill's goal from the list. Other items are not touched.
 */
export function withSkillGoal(
  items: PromiseItem[],
  skill: { id: string; name: string },
  goal: string,
  now: Date = new Date(),
): PromiseItem[] {
  const text = goal.trim().slice(0, MAX_TEXT_LENGTH);
  const linked = items.find((item) => item.skillId === skill.id);
  if (!text) return items.filter((item) => item.skillId !== skill.id);
  if (!linked) {
    return [createPromise({ text, kind: "goal", dueDate: null, skillId: skill.id, tag: skillTag(skill.name), now }), ...items];
  }
  const changed = linked.text !== text;
  return items.map((item) =>
    item.skillId === skill.id
      ? {
          ...item,
          text,
          kind: "goal",
          tag: skillTag(skill.name),
          completed: changed ? false : item.completed,
          completedAt: changed ? null : item.completedAt,
          updatedAt: now.toISOString(),
        }
      : item,
  );
}

/** Renames the tag on a skill's goal when the skill is renamed. */
export function withSkillName(items: PromiseItem[], skill: { id: string; name: string }, now: Date = new Date()): PromiseItem[] {
  const tag = skillTag(skill.name);
  return items.map((item) => (item.skillId === skill.id && item.tag !== tag ? { ...item, tag, updatedAt: now.toISOString() } : item));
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
        description: typeof raw.description === "string" ? raw.description.trim().slice(0, MAX_DESCRIPTION_LENGTH) : "",
        kind: raw.kind === "promise" ? "promise" : "goal",
        dueDate: typeof raw.dueDate === "string" && DATE_PATTERN.test(raw.dueDate) ? raw.dueDate : null,
        completed: raw.completed === true,
        completedAt: typeof raw.completedAt === "string" ? raw.completedAt : null,
        createdAt,
        updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : createdAt,
        ...(typeof raw.skillId === "string" && raw.skillId
          ? { skillId: raw.skillId, tag: typeof raw.tag === "string" ? raw.tag.slice(0, MAX_TAG_LENGTH) : null }
          : {}),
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
  description?: string;
  kind: PromiseKind;
  dueDate: string | null;
}

/** Applies an edit to one item. Completion state and creation time are kept. */
export function applyPromiseEdit(item: PromiseItem, edit: PromiseEdit, now: Date = new Date()): PromiseItem {
  return {
    ...item,
    text: edit.text.trim().slice(0, MAX_TEXT_LENGTH),
    description: (edit.description ?? "").trim().slice(0, MAX_DESCRIPTION_LENGTH),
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
 * Weight for the draw. Overdue items are most likely, then items due today, then everything
 * else, so the draw points at what needs attention first without hiding the rest.
 */
export function drawWeight(item: PromiseItem, today: string): number {
  if (item.dueDate === null) return 1;
  if (item.dueDate < today) return 3;
  if (item.dueDate === today) return 2;
  return 1;
}

export interface DrawOptions {
  /** Random source in [0, 1). Injectable so tests can make the draw deterministic. */
  random?: () => number;
  /** Item id to leave out, used by "Skip". Ignored when it is the only open item. */
  exclude?: string | null;
}

/**
 * Picks one open item, weighted by urgency. Returns null when nothing is open.
 */
export function drawRandomOpen(items: PromiseItem[], today: string, options: DrawOptions = {}): PromiseItem | null {
  const random = options.random ?? Math.random;
  let open = items.filter((item) => !item.completed);
  if (options.exclude && open.length > 1) open = open.filter((item) => item.id !== options.exclude);
  if (open.length === 0) return null;

  const weights = open.map((item) => drawWeight(item, today));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let target = random() * total;
  for (let index = 0; index < open.length; index += 1) {
    target -= weights[index];
    if (target < 0) return open[index];
  }
  return open[open.length - 1];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * A readable completion date such as "12 Dec 2026". It uses the stored UTC day, not the
 * viewer's time zone, so the server and browser render the same text.
 */
export function completedLabel(item: PromiseItem): string | null {
  if (!item.completedAt) return null;
  const day = item.completedAt.slice(0, 10);
  if (!DATE_PATTERN.test(day)) return null;
  const [year, month, date] = day.split("-");
  return `${Number(date)} ${MONTHS[Number(month) - 1]} ${year}`;
}

/** Counts items completed on or after the given YYYY-MM-DD day (UTC day of completion). */
export function countDoneSince(items: PromiseItem[], sinceDay: string): number {
  return items.filter((item) => item.completed && item.completedAt !== null && item.completedAt.slice(0, 10) >= sinceDay)
    .length;
}

/** The YYYY-MM-DD day that is `days` before `day`. Pure calendar arithmetic, no time zone. */
export function daysBefore(day: string, days: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date - days)).toISOString().slice(0, 10);
}
