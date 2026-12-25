/** Small helpers shared by the productivity tools. */
import { z } from "zod";
import { addDays, dateKey, isDateKey } from "@/features/tools/tasks/lib/dates";

export const dateInput = z.string().describe("Calendar day as YYYY-MM-DD.");

/** The server's local day, the same "today" the server-rendered pages use. */
export const todayKey = () => dateKey(new Date());

export function requireDate(value: string): string {
  if (!isDateKey(value) || dateKey(new Date(`${value}T00:00:00`)) !== value) {
    throw new Error(`"${value}" is not a date. Use YYYY-MM-DD.`);
  }
  return value;
}

export function daysAgo(days: number): string {
  return dateKey(addDays(new Date(), -days));
}

export function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}
