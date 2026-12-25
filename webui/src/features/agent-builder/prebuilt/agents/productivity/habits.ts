/** Habit, counter and promise tools. Every write is a locked read-modify-write. */
import type { Tool } from "@mastra/core/tools";
import { z } from "zod";
import {
  createPromise,
  normalizePromises,
  PROMISE_NAMESPACE,
  sortPromises,
  toggleComplete,
} from "@/features/promise-land/lib/promises";
import {
  adjustCount,
  COUNTERS_NAMESPACE,
  MAX_ITEMS,
  normalizeCounterData,
} from "@/features/tools/counters/lib/counters";
import { newId as newCounterId } from "@/features/tools/counters/lib/ids";
import {
  displayCount,
  periodKeyFor,
  settleCounter,
  settleCounters,
  streakOf,
} from "@/features/tools/counters/lib/periods";
import {
  activeHabits,
  amountOn,
  describeFrequency,
  HABIT_NAMESPACE,
  isDone,
  isScheduled,
  MAX_HABITS,
  normalizeHabitData,
  setAmount,
  sortByTime,
  toggleCompletion,
} from "@/features/tools/daily-schedule/lib/habits";
import { newId as newHabitId } from "@/features/tools/daily-schedule/lib/ids";
import { currentStreak, weekCount } from "@/features/tools/daily-schedule/lib/metrics";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { readTool, writeTool } from "../../define";
import { clip, dateInput, requireDate, todayKey } from "./shared";

const HABITS_LINK = "/tasks/daily-schedule";
const COUNTERS_LINK = "/tasks/counters";
const PROMISE_LINK = "/tasks/promise-land";

const readHabits = async (username: string) =>
  normalizeHabitData(await readUserData<unknown>(username, HABIT_NAMESPACE, null));
const readCounters = async (username: string) =>
  normalizeCounterData(await readUserData<unknown>(username, COUNTERS_NAMESPACE, null));

export function habitTools(username: string): Record<string, Tool> {
  return {
    habits_list: readTool({
      id: "habits_list",
      description: "List daily-schedule habits with ids, progress on a day and streaks.",
      input: z.object({ date: dateInput.optional().describe("Day to check, default today.") }),
      run: async ({ date }) => {
        const day = date ? requireDate(date) : todayKey();
        const data = await readHabits(username);
        return {
          date: day,
          habits: sortByTime(activeHabits(data.habits)).map((habit) => ({
            id: habit.id,
            name: habit.name,
            schedule: describeFrequency(habit),
            time: habit.time ?? undefined,
            dueThatDay: isScheduled(habit, day),
            done: isDone(data, habit, day),
            amount: habit.target === null ? undefined : `${amountOn(data, habit, day)} of ${habit.target} ${habit.unit}`.trim(),
            thisWeek: habit.frequency === "perWeek" ? `${weekCount(data, habit, day)} of ${habit.timesPerWeek}` : undefined,
            streak: currentStreak(data, habit, todayKey()),
          })),
        };
      },
    }),
    habits_log: writeTool({
      id: "habits_log",
      description: "Mark a habit done for a day, or add an amount to a counted habit.",
      input: z.object({
        id: z.string().describe("Habit id from habits_list."),
        date: dateInput.optional().describe("Default today. Not in the future."),
        add: z.number().int().positive().optional().describe("Counted habits only: amount to add. Omit to fill the target."),
      }),
      run: async ({ id, date, add }) => {
        const day = date ? requireDate(date) : todayKey();
        if (day > todayKey()) throw new Error("A future day cannot be logged.");
        let message = "";
        await updateUserData<unknown>(username, HABIT_NAMESPACE, null, (stored) => {
          const data = normalizeHabitData(stored);
          const habit = activeHabits(data.habits).find((item) => item.id === id);
          if (!habit) throw new Error("No habit has that id. Call habits_list first.");
          if (habit.target === null) {
            if (isDone(data, habit, day)) throw new Error(`"${habit.name}" is already done on ${day}.`);
            message = `Marked "${habit.name}" done on ${day}.`;
            return { ...data, completions: toggleCompletion(data.completions, day, id) };
          }
          const now = amountOn(data, habit, day);
          const amounts = setAmount(data.amounts, day, id, add ? now + add : Math.max(now, habit.target));
          message = `"${habit.name}" on ${day}: ${amounts[day]?.[id] ?? 0} of ${habit.target} ${habit.unit}`.trim() + ".";
          return { ...data, amounts };
        });
        return { message, link: HABITS_LINK };
      },
    }),
    habits_add: writeTool({
      id: "habits_add",
      description: "Add a habit to the daily schedule.",
      input: z.object({
        name: z.string().trim().min(1).max(80),
        frequency: z.enum(["daily", "weekdays", "perWeek"]).optional().describe("Default daily."),
        weekdays: z.string().optional().describe("For weekdays: digits, 0 Sunday to 6 Saturday, for example 135."),
        times_per_week: z.number().int().min(1).max(7).optional().describe("For perWeek."),
        target: z.number().int().min(1).max(100000).optional().describe("Only for counted habits, such as 8 glasses."),
        unit: z.string().max(20).optional().describe("Unit of the target."),
        time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().describe("Time of day HH:mm."),
      }),
      run: async (input) => {
        const weekdays = (input.weekdays?.match(/[0-6]/g) ?? []).map(Number);
        if (input.frequency === "weekdays" && weekdays.length === 0) throw new Error("Say which weekdays.");
        await updateUserData<unknown>(username, HABIT_NAMESPACE, null, (stored) => {
          const data = normalizeHabitData(stored);
          if (data.habits.length >= MAX_HABITS) throw new Error(`The limit is ${MAX_HABITS} habits.`);
          const habit = {
            id: newHabitId(),
            name: input.name,
            createdAt: new Date().toISOString(),
            frequency: input.frequency ?? "daily",
            weekdays,
            timesPerWeek: input.times_per_week ?? 3,
            target: input.target ?? null,
            unit: input.unit ?? "",
            color: "orange",
            time: input.time ?? null,
            archivedAt: null,
          };
          return normalizeHabitData({ ...data, habits: [...data.habits, habit] });
        });
        return { message: `Added habit "${input.name}".`, link: HABITS_LINK };
      },
    }),
    ...counterTools(username),
    ...promiseTools(username),
  };
}

function counterTools(username: string): Record<string, Tool> {
  return {
    counters_list: readTool({
      id: "counters_list",
      description: "List counters with ids, count, target and streak.",
      input: z.object({}),
      run: async () => {
        const now = new Date();
        const { counters } = await readCounters(username);
        return {
          counters: counters.map((item) => ({
            id: item.id,
            name: item.name,
            count: displayCount(item, now),
            target: item.target,
            period: item.period,
            streak: item.period === "none" ? undefined : streakOf(item, now).current,
          })),
        };
      },
    }),
    counters_log: writeTool({
      id: "counters_log",
      description: "Add to a counter. A negative amount corrects a mistake.",
      input: z.object({
        id: z.string().describe("Counter id from counters_list."),
        amount: z.number().int().min(-100000).max(100000),
      }),
      run: async ({ id, amount }) => {
        let message = "";
        await updateUserData<unknown>(username, COUNTERS_NAMESPACE, null, (stored) => {
          const data = normalizeCounterData(stored);
          if (!data.counters.some((item) => item.id === id)) throw new Error("No counter has that id. Call counters_list first.");
          const now = new Date();
          return {
            ...data,
            counters: data.counters.map((item) => {
              if (item.id !== id) return item;
              const settled = settleCounter(item, now);
              const count = adjustCount(settled.count, amount);
              message = `"${item.name}" is now ${count} of ${item.target}.`;
              return { ...settled, count };
            }),
          };
        });
        return { message, link: COUNTERS_LINK };
      },
    }),
    counters_add: writeTool({
      id: "counters_add",
      description: "Add a counter.",
      input: z.object({
        name: z.string().trim().min(1).max(80),
        target: z.number().int().min(1).max(100000),
        period: z.enum(["none", "daily", "weekly", "monthly"]).optional().describe("none is a running total (default)."),
      }),
      run: async ({ name, target, period = "none" }) => {
        await updateUserData<unknown>(username, COUNTERS_NAMESPACE, null, (stored) => {
          const now = new Date();
          const data = settleCounters(normalizeCounterData(stored), now);
          if (data.counters.length >= MAX_ITEMS) throw new Error(`The limit is ${MAX_ITEMS} counters.`);
          const counter = {
            id: newCounterId(),
            name,
            target,
            count: 0,
            createdAt: now.toISOString(),
            period,
            periodKey: period === "none" ? null : periodKeyFor(now, period),
            met: [],
          };
          return { ...data, counters: [...data.counters, counter] };
        });
        return { message: `Added counter "${name}" with a target of ${target}.`, link: COUNTERS_LINK };
      },
    }),
  };
}

function promiseTools(username: string): Record<string, Tool> {
  const read = async () =>
    normalizePromises((await readUserData<{ items?: unknown }>(username, PROMISE_NAMESPACE, { items: [] })).items);
  const change = (next: (items: ReturnType<typeof normalizePromises>) => ReturnType<typeof normalizePromises>) =>
    updateUserData<{ items?: unknown }>(username, PROMISE_NAMESPACE, { items: [] }, (current) => ({
      items: next(normalizePromises(current.items)),
    }));

  return {
    promises_list: readTool({
      id: "promises_list",
      description: "List promises and goals from Promise Land with their ids.",
      input: z.object({ include_done: z.boolean().optional() }),
      run: async ({ include_done }) => {
        const items = sortPromises(await read()).filter((item) => include_done || !item.completed);
        return {
          total: items.length,
          items: items.slice(0, 40).map((item) => ({
            id: item.id,
            text: clip(item.text, 300),
            kind: item.kind,
            due: item.dueDate,
            done: item.completed,
          })),
        };
      },
    }),
    promises_add: writeTool({
      id: "promises_add",
      description: "Add a promise (a commitment) or a goal (an aim).",
      input: z.object({
        text: z.string().trim().min(1).max(300),
        kind: z.enum(["goal", "promise"]),
        due: dateInput.optional(),
      }),
      run: async ({ text, kind, due }) => {
        const item = createPromise({ text, kind, dueDate: due ? requireDate(due) : null });
        await change((items) => [item, ...items]);
        return { message: `Added ${kind} "${text}".`, link: PROMISE_LINK };
      },
    }),
    promises_complete: writeTool({
      id: "promises_complete",
      description: "Mark an open promise or goal as kept.",
      input: z.object({ id: z.string().describe("Id from promises_list.") }),
      run: async ({ id }) => {
        let text = "";
        await change((items) => {
          const found = items.find((item) => item.id === id);
          if (!found) throw new Error("Nothing has that id. Call promises_list first.");
          if (found.completed) throw new Error("It is already marked done.");
          text = found.text;
          return items.map((item) => (item.id === id ? toggleComplete(item) : item));
        });
        return { message: `Marked "${clip(text, 80)}" done.`, link: PROMISE_LINK };
      },
    }),
  };
}
