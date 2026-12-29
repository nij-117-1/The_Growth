// src/features/tools/tasks/lib/quick-add.ts
/**
 * Natural-language quick-add. Reads a line such as
 *   "Call Ravi tomorrow p1 #Work @phone"
 * and returns the title plus the date, priority, project, and labels it found.
 *
 * Recognised words (case-insensitive, whole words only):
 *   today, tomorrow (or tmr), next week, in N day(s) / in N week(s), a weekday (mon, friday...),
 *   a date as YYYY-MM-DD, p1 to p4, #project and @label (must match an existing name; use "-" for spaces).
 * Words that are not recognised stay in the title. Times such as "5pm" are kept in the title,
 * because tasks store a date only, not a time.
 */
import type { Label, Project, TaskPriority } from "../types";
import { addDays, dateKey, isDateKey } from "./dates";
import { nameKey } from "./named-items";

export interface QuickAddResult {
  title: string;
  dueDate: string | null;
  priority: TaskPriority | null;
  projectId: string | null;
  labelIds: string[];
  /** Human-readable tokens that were applied, for the preview under the field. */
  applied: string[];
}

interface QuickAddContext {
  today: Date;
  projects: Project[];
  labels: Label[];
}

const WEEKDAYS: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The next occurrence of a weekday, counting today as a match. */
function nextWeekday(today: Date, weekday: number): Date {
  const offset = (weekday - today.getDay() + 7) % 7;
  return addDays(today, offset);
}

function cleanWord(token: string): string {
  return token.replace(/[,.!?;:]+$/, "");
}

/** True when a YYYY-MM-DD string is a real calendar day (rejects 2027-13-45 and 2027-02-30). */
function isRealDateKey(key: string): boolean {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function longDate(key: string): string {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

export function parseQuickAdd(input: string, context: QuickAddContext): QuickAddResult {
  const tokens = input.trim().split(/\s+/).filter(Boolean);
  const remaining: string[] = [];
  const applied: string[] = [];
  const labelIds: string[] = [];
  let dueDate: string | null = null;
  let priority: TaskPriority | null = null;
  let projectId: string | null = null;

  const setDate = (date: Date, label: string) => {
    if (dueDate !== null) return false;
    dueDate = dateKey(date);
    applied.push(`Due ${label}`);
    return true;
  };

  for (let index = 0; index < tokens.length; index += 1) {
    const raw = tokens[index];
    const word = cleanWord(raw).toLowerCase();
    const next = cleanWord(tokens[index + 1] ?? "").toLowerCase();

    if (/^p[1-4]$/.test(word)) {
      if (priority === null) {
        priority = Number(word[1]) as TaskPriority;
        applied.push(`P${priority}`);
        continue;
      }
    } else if (raw.startsWith("#") && raw.length > 1) {
      const name = nameKey(cleanWord(raw.slice(1)));
      const project = context.projects.find((item) => nameKey(item.name) === name);
      if (project && projectId === null) {
        projectId = project.id;
        applied.push(`#${project.name}`);
        continue;
      }
    } else if (raw.startsWith("@") && raw.length > 1) {
      const name = nameKey(cleanWord(raw.slice(1)));
      const label = context.labels.find((item) => nameKey(item.name) === name);
      if (label && !labelIds.includes(label.id)) {
        labelIds.push(label.id);
        applied.push(`@${label.name}`);
        continue;
      }
    } else if (word === "today") {
      if (setDate(context.today, "today")) continue;
    } else if (word === "tomorrow" || word === "tmr") {
      if (setDate(addDays(context.today, 1), "tomorrow")) continue;
    } else if (word === "next" && next === "week") {
      if (setDate(addDays(context.today, 7), "next week")) {
        index += 1;
        continue;
      }
    } else if (word === "in" && /^\d+$/.test(next) && ["day", "days", "week", "weeks"].includes(cleanWord(tokens[index + 2] ?? "").toLowerCase())) {
      const count = Number(next);
      const unit = cleanWord(tokens[index + 2] ?? "").toLowerCase();
      const days = unit.startsWith("week") ? count * 7 : count;
      if (count > 0 && count < 3650 && setDate(addDays(context.today, days), `in ${count} ${unit}`)) {
        index += 2;
        continue;
      }
    } else if (Object.prototype.hasOwnProperty.call(WEEKDAYS, word)) {
      const weekday = WEEKDAYS[word];
      if (setDate(nextWeekday(context.today, weekday), WEEKDAY_NAMES[weekday])) continue;
    } else if (isDateKey(word) && isRealDateKey(word)) {
      const [year, month, day] = word.split("-").map(Number);
      if (setDate(new Date(year, month - 1, day), longDate(word))) continue;
    }

    remaining.push(raw);
  }

  const title = remaining.join(" ").trim() || input.trim();
  return { title: title.slice(0, 200), dueDate, priority, projectId, labelIds, applied };
}
