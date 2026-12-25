/** One-tap examples for a new user. Each can be edited or deleted like any other habit. */
import type { HabitInput } from "../hooks/useHabitStore";

export const STARTER_HABITS: HabitInput[] = [
  { name: "Drink water", frequency: "daily", weekdays: [], timesPerWeek: 3, target: 8, unit: "glasses", color: "blue", time: null },
  { name: "Read 10 pages", frequency: "daily", weekdays: [], timesPerWeek: 3, target: null, unit: "", color: "violet", time: "21:30" },
  { name: "Brush teeth", frequency: "daily", weekdays: [], timesPerWeek: 3, target: 2, unit: "times", color: "blue", time: null },
  { name: "Stretch for 5 minutes", frequency: "daily", weekdays: [], timesPerWeek: 3, target: null, unit: "", color: "green", time: null },
  { name: "Exercise", frequency: "perWeek", weekdays: [], timesPerWeek: 3, target: null, unit: "", color: "green", time: "07:00" },
];
