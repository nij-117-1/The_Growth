/** The private budget sheet: names and amounts only. Pure and client-safe. */
import { z } from "zod";

export const BUDGET_LIMITS = { lines: 60, label: 60, amount: 1_000_000_000, months: 36 } as const;

export const LineSchema = z.object({
  kind: z.enum(["in", "out"]),
  label: z.string().trim().min(1, "Give every line a name.").max(BUDGET_LIMITS.label),
  amount: z.number("Give every line an amount.").min(0, "Amounts cannot be negative.").max(BUDGET_LIMITS.amount, "That amount is too big."),
});
export type Line = z.infer<typeof LineSchema>;

export const MonthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Pick a month.");
export const LinesSchema = z.array(LineSchema).max(BUDGET_LIMITS.lines);

export type Budget = Record<string, Line[]>;

export function totals(lines: readonly { kind: "in" | "out"; amount: number }[]) {
  const sum = (kind: "in" | "out") =>
    lines.reduce((total, line) => total + (line.kind === kind && Number.isFinite(line.amount) ? Math.round(line.amount * 100) : 0), 0);
  const income = sum("in");
  const spent = sum("out");
  return { income: income / 100, spent: spent / 100, left: (income - spent) / 100 };
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;

/** "2026-07" to "July 2026". Expects a month that passed MonthSchema. */
export function monthLabel(month: string): string {
  const [year, number] = month.split("-");
  return `${MONTH_NAMES[Number(number) - 1] ?? number} ${year}`;
}

export interface MonthSummary {
  month: string;
  income: number;
  spent: number;
  left: number;
  lines: number;
}

/** Every saved month, newest first. Months are "YYYY-MM", so a plain sort is a date sort. */
export function monthSummaries(budget: Budget): MonthSummary[] {
  return Object.keys(budget)
    .sort()
    .reverse()
    .map((month) => ({ month, ...totals(budget[month]), lines: budget[month].length }));
}

/** Each money-out line with its share of all money out, as a whole percent. Lines with no amount are left out. */
export function outgoingShares(lines: readonly { kind: "in" | "out"; label: string; amount: number }[]): { label: string; amount: number; percent: number }[] {
  const { spent } = totals(lines);
  return lines
    .filter((line) => line.kind === "out" && Number.isFinite(line.amount) && line.amount > 0)
    .map((line) => ({ label: line.label, amount: line.amount, percent: spent > 0 ? Math.round((line.amount * 100) / spent) : 0 }));
}

/** True when two sheets hold the same lines in the same order. Used to tell unsaved edits from saved ones. */
export function sameLines(a: readonly Line[], b: readonly Line[]): boolean {
  return a.length === b.length && a.every((line, index) => line.kind === b[index].kind && line.label === b[index].label && line.amount === b[index].amount);
}

export function normalizeBudget(stored: unknown): Budget {
  const budget: Budget = {};
  for (const [month, lines] of Object.entries((stored ?? {}) as Record<string, unknown>)) {
    const parsed = LinesSchema.safeParse(lines);
    if (MonthSchema.safeParse(month).success && parsed.success) budget[month] = parsed.data;
  }
  return budget;
}
