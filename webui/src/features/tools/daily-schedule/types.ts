// src/features/tools/daily-schedule/types.ts

/** daily: every day. weekdays: only the chosen days. perWeek: a number of days each Monday-to-Sunday week. */
export type HabitFrequency = "daily" | "weekdays" | "perWeek";

export const HABIT_COLORS = ["orange", "blue", "green", "violet", "rose", "amber"] as const;
export type HabitColor = (typeof HABIT_COLORS)[number];

export interface Habit {
  id: string;
  name: string;
  createdAt: string;
  frequency: HabitFrequency;
  /** 0 = Sunday ... 6 = Saturday. Used when frequency is "weekdays". */
  weekdays: number[];
  /** Days per week (1-7). Used when frequency is "perWeek". */
  timesPerWeek: number;
  /** null for a yes/no habit. A number for a counted habit, such as 8 glasses of water. */
  target: number | null;
  /** Shown next to counted amounts, e.g. "glasses" or "pages". */
  unit: string;
  color: HabitColor;
  /** Time of day to do it, as 24-hour HH:MM. null means any time. */
  time: string | null;
  /** "After I ..., I will": what comes just before it. */
  cue?: string;
  /** The two-minute version that still counts. */
  tiny?: string;
  /** Why it matters to the person. */
  why?: string;
  /** A page in this app ("/tasks/promises") or a web address, opened in the same tab. */
  link?: string;
  /** Archived habits keep their history but leave Today and new metrics. */
  archivedAt: string | null;
  /** The section (Morning, Afternoon, or one the user made) this task is listed under. null is "Anytime". Optional on input; the store always fills it. */
  sectionId?: string | null;
}

/** A part of the day the user groups tasks under. Order in the list is the order on Today. */
export interface Section {
  id: string;
  name: string;
}

/** Map of YYYY-MM-DD day to the ids of yes/no habits ticked on that day. */
export type Completions = Record<string, string[]>;

/** Map of YYYY-MM-DD day to habit id to the amount logged for a counted habit. */
export type Amounts = Record<string, Record<string, number>>;

export interface HabitData {
  habits: Habit[];
  completions: Completions;
  amounts: Amounts;
  sections: Section[];
}

export type HabitView = "today" | "week" | "insights" | "manage";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
