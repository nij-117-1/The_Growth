// src/features/tools/daily-schedule/lib/metrics.ts
/**
 * Pure metrics for the Habit Tracker: streaks, completion rates, daily and weekday series, and
 * the yearly heatmap. Each habit is judged by its own schedule:
 *   - daily and weekdays habits are judged per scheduled day;
 *   - perWeek habits are judged per Monday-to-Sunday week (met when ticked on enough days).
 * The current, unfinished day or week is left out until it is met, so it never breaks a streak
 * or lowers a rate.
 */
import type { Habit, HabitData } from "../types";
import { addDays, dateKey, dayRange, daysBetween, parseDateKey, weekdayOf, weekStartKey } from "./dates";
import { activeHabits, amountOn, isDone, isScheduled } from "./habits";

/** How far back streak calculations look. Two years keeps the work small and is more than any streak needs. */
const STREAK_LOOKBACK_DAYS = 730;
const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export interface Period {
  key: string;
  met: boolean;
  current: boolean;
}

/** The day a habit was created, as a day key. Invalid dates count as the earliest possible day. */
function createdKey(habit: Habit): string {
  const created = new Date(habit.createdAt);
  return Number.isNaN(created.getTime()) ? "0000-01-01" : dateKey(created);
}

/**
 * The first day a habit can be judged on: its creation day, or an earlier day the user filled in
 * afterwards, and never after today.
 */
export function habitStartKey(data: HabitData, habit: Habit, today: string): string {
  let start = createdKey(habit);
  if (start > today) start = today;
  for (const day of habit.target === null ? Object.keys(data.completions) : Object.keys(data.amounts)) {
    if (day < start && amountOn(data, habit, day) > 0) start = day;
  }
  return start;
}

/** Days ticked in the Monday-to-Sunday week that contains `day`, up to and including that day. */
export function weekCount(data: HabitData, habit: Habit, day: string): number {
  return dayRange(weekStartKey(day), day).filter((key) => isDone(data, habit, key)).length;
}

/**
 * The periods a habit is judged on between two day keys, oldest first. Unfinished current periods
 * are dropped (see the file comment).
 */
export function habitPeriods(data: HabitData, habit: Habit, from: string, to: string, today: string): Period[] {
  if (from > to) return [];

  if (habit.frequency !== "perWeek") {
    return dayRange(from, to)
      .filter((day) => isScheduled(habit, day))
      .map((day) => ({ key: day, met: isDone(data, habit, day), current: day === today }))
      .filter((period) => period.met || !period.current);
  }

  const perWeek = new Map<string, number>();
  for (const day of dayRange(weekStartKey(from), to)) {
    const week = weekStartKey(day);
    const count = perWeek.get(week) ?? 0;
    perWeek.set(week, count + (isDone(data, habit, day) ? 1 : 0));
  }
  const currentWeek = weekStartKey(today);
  const periods: Period[] = [];
  for (const [key, count] of perWeek) {
    const met = count >= habit.timesPerWeek;
    const current = key === currentWeek;
    // A week the habit only partly covered (it started midweek) never counts as a miss.
    const partial = key < habitStartKey(data, habit, today);
    if (met || (!current && !partial)) periods.push({ key, met, current });
  }
  return periods;
}

/** Consecutive met periods ending at the latest completed one. */
export function currentStreak(data: HabitData, habit: Habit, today: string): number {
  const from = dateKey(addDays(parseDateKey(today), -STREAK_LOOKBACK_DAYS));
  const periods = habitPeriods(data, habit, from, today, today);
  let count = 0;
  for (let index = periods.length - 1; index >= 0; index -= 1) {
    if (!periods[index].met) break;
    count += 1;
  }
  return count;
}

/** The longest run of met periods since the habit was created. */
export function longestStreak(data: HabitData, habit: Habit, today: string): number {
  const periods = habitPeriods(data, habit, habitStartKey(data, habit, today), today, today);
  let best = 0;
  let run = 0;
  for (const period of periods) {
    run = period.met ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/**
 * Share of the last `days` days (or weeks, for perWeek habits) that were met, as a percentage.
 * Days before the habit existed are not counted. Returns null when there is nothing to judge yet.
 */
export function completionRate(data: HabitData, habit: Habit, today: string, days: number): number | null {
  const windowStart = dateKey(addDays(parseDateKey(today), -(days - 1)));
  const start = habitStartKey(data, habit, today);
  const from = windowStart > start ? windowStart : start;
  const periods = habitPeriods(data, habit, from, today, today);
  if (periods.length === 0) return null;
  const met = periods.filter((period) => period.met).length;
  return Math.round((met / periods.length) * 100);
}

/** Total logged for a habit across all days. Yes/no habits count ticks. */
export function totalLogged(data: HabitData, habit: Habit): number {
  const days = new Set([...Object.keys(data.completions), ...Object.keys(data.amounts)]);
  let total = 0;
  for (const day of days) total += amountOn(data, habit, day);
  return total;
}

/** Daily series for one habit: what was logged and whether it was met, oldest first. */
export function dailySeries(data: HabitData, habit: Habit, today: string, days: number) {
  const start = dateKey(addDays(parseDateKey(today), -(days - 1)));
  return dayRange(start, today).map((day) => ({
    day,
    amount: amountOn(data, habit, day),
    scheduled: isScheduled(habit, day),
    done: isDone(data, habit, day),
  }));
}

/**
 * Overall score for one day across the daily and weekday habits that existed that day.
 * Weekly habits are left out here because they are judged per week.
 */
export function dayScore(data: HabitData, habits: Habit[], day: string): { done: number; scheduled: number } {
  let done = 0;
  let scheduled = 0;
  for (const habit of habits) {
    if (habit.frequency === "perWeek") continue;
    if (!isScheduled(habit, day)) continue;
    const met = isDone(data, habit, day);
    if (!met && createdKey(habit) > day) continue;
    scheduled += 1;
    if (met) done += 1;
  }
  return { done, scheduled };
}

export interface HeatCell {
  day: string;
  ratio: number | null;
  done: number;
  scheduled: number;
}

/** One cell per day for the yearly heatmap, oldest first. ratio is null on days with nothing scheduled. */
export function heatmap(data: HabitData, habits: Habit[], today: string, days = 365): HeatCell[] {
  const start = dateKey(addDays(parseDateKey(today), -(days - 1)));
  return dayRange(start, today).map((day) => {
    const { done, scheduled } = dayScore(data, habits, day);
    return { day, ratio: scheduled === 0 ? null : done / scheduled, done, scheduled };
  });
}

/** Percentage done per day for the last `days` days. null where nothing was scheduled. */
export function dailyTrend(data: HabitData, habits: Habit[], today: string, days: number) {
  const start = dateKey(addDays(parseDateKey(today), -(days - 1)));
  return dayRange(start, today).map((day) => {
    const { done, scheduled } = dayScore(data, habits, day);
    // Today is still open, so an untouched today is a gap, not a zero.
    if (day === today && done === 0) return { day, percent: null };
    return { day, percent: scheduled === 0 ? null : Math.round((done / scheduled) * 100) };
  });
}

/** Average percentage done for each weekday over the last `days` days. */
export function weekdayAverages(data: HabitData, habits: Habit[], today: string, days = 90) {
  const totals = Array.from({ length: 7 }, () => ({ sum: 0, count: 0 }));
  const start = dateKey(addDays(parseDateKey(today), -(days - 1)));
  for (const day of dayRange(start, today)) {
    const { done, scheduled } = dayScore(data, habits, day);
    if (scheduled === 0 || (day === today && done < scheduled)) continue;
    const bucket = totals[weekdayOf(day)];
    bucket.sum += done / scheduled;
    bucket.count += 1;
  }
  return totals.map((bucket, index) => ({
    weekday: WEEKDAY_NAMES[index],
    short: WEEKDAY_NAMES[index].slice(0, 3),
    percent: bucket.count === 0 ? null : Math.round((bucket.sum / bucket.count) * 100),
  }));
}

/**
 * Runs of days where everything due was done. Days with nothing due neither add to nor break a
 * run, and an unfinished today does not break it.
 */
export function perfectDayStreaks(data: HabitData, habits: Habit[], today: string): { current: number; longest: number } {
  const from = dateKey(addDays(parseDateKey(today), -STREAK_LOOKBACK_DAYS));
  let run = 0;
  let longest = 0;
  for (const day of dayRange(from, today)) {
    const { done, scheduled } = dayScore(data, habits, day);
    if (scheduled === 0) continue;
    if (done === scheduled) run += 1;
    else if (day !== today) run = 0;
    longest = Math.max(longest, run);
  }
  return { current: run, longest };
}

export interface OverviewMetrics {
  todayDone: number;
  todayDue: number;
  rate7: number | null;
  dayStreak: number;
  longestDayStreak: number;
  rate30: number | null;
  perfectDays30: number;
  bestCurrentStreak: number;
  /** "day" or "week", matching the habit that holds the best current streak. */
  bestStreakUnit: "day" | "week";
  bestWeekday: string | null;
  habits: {
    id: string;
    name: string;
    color: Habit["color"];
    rate30: number | null;
    current: number;
    longest: number;
    total: number;
  }[];
}

/** Summary numbers for the Insights tab, across active habits. */
export function overviewMetrics(data: HabitData, allHabits: Habit[], today: string): OverviewMetrics {
  const habits = activeHabits(allHabits);
  const last30 = dayRange(dateKey(addDays(parseDateKey(today), -29)), today);
  let doneSum = 0;
  let scheduledSum = 0;
  let perfectDays30 = 0;
  let done7 = 0;
  let scheduled7 = 0;
  for (const [index, day] of last30.entries()) {
    const { done, scheduled } = dayScore(data, habits, day);
    doneSum += done;
    // An unfinished today only adds what is already done, so it cannot lower the rate.
    scheduledSum += day === today ? done : scheduled;
    if (scheduled > 0 && done === scheduled) perfectDays30 += 1;
    if (index >= last30.length - 7) {
      done7 += done;
      scheduled7 += day === today ? done : scheduled;
    }
  }

  const weekdays = weekdayAverages(data, habits, today);
  const ranked = weekdays.filter((entry) => entry.percent !== null);
  const best = ranked.reduce<(typeof ranked)[number] | null>(
    (top, entry) => (top === null || (entry.percent ?? 0) > (top.percent ?? 0) ? entry : top),
    null,
  );
  const bestPercent = best?.percent ?? 0;

  const perHabit = habits.map((habit) => ({
    id: habit.id,
    name: habit.name,
    color: habit.color,
    rate30: completionRate(data, habit, today, 30),
    current: currentStreak(data, habit, today),
    longest: longestStreak(data, habit, today),
    total: totalLogged(data, habit),
  }));

  const top = habits.reduce<{ streak: number; unit: "day" | "week" }>(
    (acc, habit, index) =>
      perHabit[index].current > acc.streak
        ? { streak: perHabit[index].current, unit: habit.frequency === "perWeek" ? "week" : "day" }
        : acc,
    { streak: 0, unit: "day" },
  );

  const todayScore = dayScore(data, habits, today);
  const streaks = perfectDayStreaks(data, habits, today);

  return {
    todayDone: todayScore.done,
    todayDue: todayScore.scheduled,
    rate7: scheduled7 === 0 ? null : Math.round((done7 / scheduled7) * 100),
    dayStreak: streaks.current,
    longestDayStreak: streaks.longest,
    rate30: scheduledSum === 0 ? null : Math.round((doneSum / scheduledSum) * 100),
    perfectDays30,
    bestCurrentStreak: top.streak,
    bestStreakUnit: top.unit,
    bestWeekday: best && bestPercent > 0 ? best.weekday : null,
    habits: perHabit,
  };
}

/** Whole days since the habit was created, for display. */
export function daysSince(createdAt: string, today: string): number {
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return 0;
  return Math.max(0, daysBetween(dateKey(created), today));
}
