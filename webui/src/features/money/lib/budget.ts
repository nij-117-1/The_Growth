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

export function normalizeBudget(stored: unknown): Budget {
  const budget: Budget = {};
  for (const [month, lines] of Object.entries((stored ?? {}) as Record<string, unknown>)) {
    const parsed = LinesSchema.safeParse(lines);
    if (MonthSchema.safeParse(month).success && parsed.success) budget[month] = parsed.data;
  }
  return budget;
}
