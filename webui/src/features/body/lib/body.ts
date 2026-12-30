/** Pure rules for the Body area. Client-safe. A simple guide, not a medical measure. */
import { dayNumber, lastDays, shiftDay } from "../../tools/food-diary/lib/days";
import type { Readiness } from "../../path/lib/readiness";
import { CheckSchema, MoveSchema, SettingsSchema, SleepSchema, WindDownSchema, type AgeGroup, type BodyDoc, type CheckId, type SleepNight } from "../types";

const KEEP = 400;

export const emptyDoc = (): BodyDoc => ({
  settings: { age: "adult", bedtime: null },
  nights: [],
  experiment: null,
  water: [],
  plate: [],
  moves: [],
  checks: [],
  windDown: [],
});

/** Reads a stored file, dropping records that are not well formed. */
export function normalizeBody(raw: unknown): BodyDoc {
  const doc = (raw ?? {}) as Partial<Record<keyof BodyDoc, unknown>>;
  const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : []);
  const settings = SettingsSchema.safeParse(doc.settings);
  const experiment = doc.experiment as BodyDoc["experiment"];
  return {
    settings: settings.success ? settings.data : emptyDoc().settings,
    nights: list(doc.nights).flatMap((item) => SleepSchema.safeParse(item).data ?? []),
    experiment: experiment && typeof experiment.id === "string" && typeof experiment.start === "string" && Array.isArray(experiment.done) ? experiment : null,
    water: list(doc.water).filter((item) => typeof item.date === "string" && typeof item.glasses === "number") as BodyDoc["water"],
    plate: list(doc.plate).filter((item) => typeof item.date === "string" && Array.isArray(item.ids)) as BodyDoc["plate"],
    moves: list(doc.moves).flatMap((item) => {
      const parsed = MoveSchema.safeParse(item);
      return parsed.success && typeof item.id === "string" ? [{ ...parsed.data, id: item.id }] : [];
    }),
    checks: list(doc.checks).flatMap((item) => CheckSchema.safeParse(item).data ?? []),
    windDown: list(doc.windDown).flatMap((item) => WindDownSchema.safeParse(item).data ?? []),
  };
}

/** One record per date, newest first, with a size limit. */
export function upsertByDate<T extends { date: string }>(list: T[], item: T): T[] {
  return [item, ...list.filter((other) => other.date !== item.date)].sort((a, b) => b.date.localeCompare(a.date)).slice(0, KEEP);
}

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

/** Hours between bed and wake, to the nearest quarter. The night may cross midnight. */
export function sleepHours(night: Pick<SleepNight, "bed" | "wake">): number {
  const minutes = (minutesOf(night.wake) - minutesOf(night.bed) + 1440) % 1440;
  return Math.round(minutes / 15) / 4;
}

/** Recommended hours (CDC, NHLBI): adults 7 or more, teenagers 8 to 10. */
export const sleepNeed = (age: AgeGroup) => (age === "teen" ? 8 : 7);

/** WHO: adults 150 moderate minutes a week; ages 5 to 17 an average of 60 a day. */
export const weeklyMinutesGoal = (age: AgeGroup) => (age === "teen" ? 420 : 150);

const within = (date: string, today: string, from: number, to: number) => {
  const age = (dayNumber(today) ?? 0) - (dayNumber(date) ?? 0);
  return age >= from && age < to;
};

export interface SleepWeek {
  label: string;
  nights: number;
  average: number | null;
  /** Minutes between the earliest and latest bedtime. */
  spread: number | null;
}

/** Bedtime on a line that runs through midnight, so 23:30 and 00:30 are an hour apart. */
const bedLine = (bed: string) => (minutesOf(bed) + 720) % 1440;

/** The last four weeks, oldest first. */
export function sleepTrend(nights: SleepNight[], today: string): SleepWeek[] {
  return [3, 2, 1, 0].map((week) => {
    const inWeek = nights.filter((night) => within(night.date, today, week * 7, week * 7 + 7));
    const hours = inWeek.map(sleepHours);
    const beds = inWeek.map((night) => bedLine(night.bed));
    return {
      label: week === 0 ? "This week" : week === 1 ? "Last week" : `${week} weeks ago`,
      nights: inWeek.length,
      average: hours.length ? Math.round((hours.reduce((a, b) => a + b, 0) / hours.length) * 10) / 10 : null,
      spread: beds.length > 1 ? Math.max(...beds) - Math.min(...beds) : null,
    };
  });
}

export function weekMovement(doc: BodyDoc, today: string) {
  const moves = doc.moves.filter((move) => within(move.date, today, 0, 7));
  return {
    minutes: moves.reduce((sum, move) => sum + move.minutes, 0),
    strengthDays: new Set(moves.filter((move) => move.kind === "strength").map((move) => move.date)).size,
  };
}

export interface NextAction {
  title: string;
  why: string;
  href: string;
}

/** One small thing for today. */
export function nextAction(doc: BodyDoc, today: string, level: Readiness): NextAction {
  if (level === "rest") return { title: "Rest today", why: "Your check-in says to hold back.", href: "/path/recovery" };
  if (!doc.checks.length) return { title: "Do the 5 minute start check", why: "It shows where you are, so you can start at the right step.", href: "/personal/body#check" };
  const week = weekMovement(doc, today);
  if (level === "easy") return { title: "A gentle 5 minute stretch", why: "A lighter day still counts.", href: "/personal/body/timer?preset=mobility-5" };
  if (week.strengthDays < 2 && !doc.moves.some((move) => move.kind === "strength" && move.date >= shiftDay(today, -1))) {
    return { title: "A short strength session", why: "Two days a week is the usual advice.", href: "/personal/body/timer?preset=strength" };
  }
  if (week.minutes < weeklyMinutesGoal(doc.settings.age)) return { title: "A brisk walk", why: `${week.minutes} active minutes logged in the last 7 days.`, href: "/personal/body#move" };
  return { title: "Stretch for 10 minutes", why: "Your movement for the week is done.", href: "/personal/body/timer?preset=mobility-10" };
}

export interface DayOverview {
  date: string;
  /** Short weekday name, the same on server and client. */
  weekday: string;
  sleep: boolean;
  glasses: number;
  habits: number;
  minutes: number;
}

/** The last seven days, oldest first, with what was logged on each. Missed days are shown plainly, not as failures. */
export function weekOverview(doc: BodyDoc, today: string): DayOverview[] {
  return lastDays(today, 7).map((date) => ({
    date,
    weekday: new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }),
    sleep: doc.nights.some((night) => night.date === date),
    glasses: doc.water.find((item) => item.date === date)?.glasses ?? 0,
    habits: doc.plate.find((item) => item.date === date)?.ids.length ?? 0,
    minutes: doc.moves.filter((move) => move.date === date).reduce((sum, move) => sum + move.minutes, 0),
  }));
}

/** How many of the four daily areas have something logged today. */
export function areasLoggedToday(day: DayOverview): number {
  return [day.sleep, day.glasses > 0, day.habits > 0, day.minutes > 0].filter(Boolean).length;
}

export interface Placement {
  title: string;
}

/** Where to begin after a check. These cut-offs are this app's own, not a fitness standard. */
export function placement(results: Partial<Record<CheckId, number>>): Placement[] {
  const out: Placement[] = [];
  const push = results.pushups;
  if (push !== undefined) {
    out.push({ title: push === 0 ? "Strength: start at the first step" : push < 10 ? "Strength: start with wall and raised push-ups" : "Strength: you can tick the early steps in the start check" });
  }
  if (results.walk !== undefined) {
    out.push({ title: results.walk < 20 ? "Stamina: start with the walking steps" : results.walk < 30 ? "Stamina: build to a 30 minute brisk walk" : "Stamina: you are ready to try the walk and run steps" });
  }
  if (results["toe-reach"] !== undefined || results["shoulder-reach"] !== undefined) out.push({ title: "Flexibility: try the 5 minute routine first" });
  return out;
}
