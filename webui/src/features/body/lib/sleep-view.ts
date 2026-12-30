/** Pure helpers for the Sleep screen: usual times to prefill a night, and the nights shown as bars. Client-safe. */
import { lastDays } from "../../tools/food-diary/lib/days";
import { WIND_DOWN, type SleepNight, type WindDownDay, type WindDownId } from "../types";
import { sleepHours, upsertByDate } from "./body";

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Bedtime on a line that runs through midnight, so 23:30 and 00:30 sit an hour apart. */
const bedLine = (bed: string) => (minutesOf(bed) + 720) % 1440;
const fromBedLine = (value: number) => (Math.round(value) - 720 + 1440) % 1440;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** The usual bedtime and wake time from the last seven nights, or null when there are none. */
export function usualTimes(nights: SleepNight[]): { bed: string; wake: string } | null {
  const recent = [...nights].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  if (!recent.length) return null;
  return {
    bed: clock(fromBedLine(median(recent.map((night) => bedLine(night.bed))))),
    wake: clock(median(recent.map((night) => minutesOf(night.wake)))),
  };
}

export interface NightBar {
  date: string;
  /** Null when no night was logged for that morning. */
  hours: number | null;
}

/** One bar per day for the last `count` days, oldest first. A missing night is null, so the gap stays visible. */
export function nightBars(nights: SleepNight[], today: string, count = 28): NightBar[] {
  const byDate = new Map(nights.map((night) => [night.date, night]));
  return lastDays(today, count).map((date) => {
    const night = byDate.get(date);
    return { date, hours: night ? sleepHours(night) : null };
  });
}

/** Ticks or unticks one wind-down step on a day. Used by the server action and by the optimistic tick in the page. */
export function setTick(days: WindDownDay[], date: string, id: WindDownId, checked: boolean): WindDownDay[] {
  const ticked = new Set<WindDownId>(days.find((day) => day.date === date)?.ids ?? []);
  if (checked) ticked.add(id);
  else ticked.delete(id);
  const ids = WIND_DOWN.map((step) => step.id).filter((step) => ticked.has(step));
  return upsertByDate(days, { date, ids });
}

/** The goal gap in plain words, to the nearest quarter hour. */
export function goalGap(hours: number, need: number): string {
  if (hours >= need) return `Meets your ${need}-hour goal.`;
  const gap = Math.round((need - hours) * 4) / 4;
  return `${gap} hours under your ${need}-hour goal.`;
}
