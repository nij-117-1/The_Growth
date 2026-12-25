/** Client-safe schemas and pure logic for the people tools: plans, saved talk feedback, promises, score history. */
import { z } from "zod";

export const MAX_ITEMS = 50;
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const text = (max: number) => z.string().trim().max(max);

export function addDays(date: string, days: number): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

/* Hard conversation planner */
export const PLAN_FIELDS = [
  { id: "about", label: "What is it about, and with whom?", hint: "No real names. For example: my flatmate and the cleaning." },
  { id: "calm", label: "Calm down first: what do you feel, and what would help you stay steady?", hint: "Nervous. I will breathe out slowly and not start late at night." },
  { id: "them", label: "Their side: what might they feel and need?", hint: "Tired after shifts. Wants to feel they are not being blamed." },
  { id: "say", label: "Your words: what happened, how it affects you, what you need", hint: "When the dishes stay overnight I feel stuck. Can we agree a time?" },
  { id: "agree", label: "What would you accept, and what will you do if it goes badly?", hint: "A rota for two weeks. If it gets heated, I will ask to stop and come back tomorrow." },
] as const;

export const planSchema = z.object({
  about: text(600).min(1),
  calm: text(600),
  them: text(600),
  say: text(600),
  agree: text(600),
  /** When to ask how it went. */
  followUpDay: day,
});
export type PlanInput = z.input<typeof planSchema>;

export const outcomeSchema = z.object({ id: z.string().max(64), note: text(1000) });
export const storedPlanSchema = planSchema.extend({
  id: z.string().max(64),
  createdDay: day,
  /** Set once the person says they had the talk. */
  doneDay: day.nullable(),
  outcome: text(1000),
});
export type Plan = z.output<typeof storedPlanSchema>;

export const isDue = (plan: Plan, today: string) => plan.doneDay === null && plan.followUpDay <= today;

/* Feedback saved from Everyday Conversations: feedback and three habits, never the chat. */
export const HABITS = [
  { id: "asked", label: "Asked a question" },
  { id: "noBlame", label: "No “you always” or “you never”" },
  { id: "named", label: "Said what you feel or need" },
] as const;
export type Habits = Record<(typeof HABITS)[number]["id"], boolean>;

/** Simple English word checks. They can miss things, so screens call them clues, not a grade. */
export function habitsOf(lines: readonly string[]): Habits {
  const all = lines.join("\n").toLowerCase().replace(/’/g, "'");
  return {
    asked: all.includes("?"),
    noBlame: !/\byou (always|never)\b/.test(all),
    named: /\bi (feel|felt|need|would like|want|am|was)\b|\bi'm\b|\bi'd like\b/.test(all),
  };
}

export const savedTalkSchema = z.object({
  id: z.string().max(64),
  who: z.string().max(30),
  wentWell: text(600),
  tryInstead: text(600),
  sayThis: text(600),
  habits: z.object({ asked: z.boolean(), noBlame: z.boolean(), named: z.boolean() }),
  createdDay: day,
});
export type SavedTalk = z.output<typeof savedTalkSchema>;

/** For each habit, in how many of the latest talks it appeared. */
export function habitCounts(talks: readonly SavedTalk[], latest = 5) {
  const recent = talks.slice(0, latest);
  return HABITS.map((habit) => ({ ...habit, count: recent.filter((talk) => talk.habits[habit.id]).length, of: recent.length }));
}

/* Promises */
export const promiseInput = z.object({ text: text(200).min(1) });
export const promiseSchema = promiseInput.extend({
  id: z.string().max(64),
  createdDay: day,
  checkedDay: day,
  status: z.enum(["open", "kept", "missed"]),
});
export type Promised = z.output<typeof promiseSchema>;
/** Weekly check. */
export const needsCheck = (item: Promised, today: string) => item.status === "open" && addDays(item.checkedDay, 7) <= today;

/* Negotiation and Executive EQ history. Numbers and fixed labels only, apart from a short title. */
const score10 = z.number().int().min(0).max(10);
export const negotiationItem = z.object({
  id: z.string().max(64),
  title: z.string().max(200),
  domain: z.string().max(100),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  score: z.number().int().min(0).max(100),
  reviewCount: z.number().int().min(0).max(1000),
  endedAt: z.string().max(40),
  categories: z
    .object({ preparation: score10, communication: score10, strategy: score10, listening: score10, problem_solving: score10, flexibility: score10 })
    .optional(),
});
export type NegotiationItem = z.output<typeof negotiationItem>;

export const eqItem = z.object({
  id: z.string().max(64),
  at: z.string().max(40),
  grade: z.enum(["A", "B", "C", "D", "F"]),
  status: z.enum(["Increased", "Maintained", "Diminished", "Completely Lost"]),
});
export type EqItem = z.output<typeof eqItem>;

export const HISTORY_KINDS = ["negotiation", "executive-eq"] as const;
export type HistoryKind = (typeof HISTORY_KINDS)[number];
export const HISTORY_ITEMS = { negotiation: negotiationItem, "executive-eq": eqItem } as const;
export interface History<T = unknown> {
  /** The person chose to keep this on their account. */
  on: boolean;
  items: T[];
}

/** Keeps the valid records of a stored list. */
export function validItems<S extends z.ZodType>(schema: S, stored: unknown): z.output<S>[] {
  return (Array.isArray(stored) ? stored : []).flatMap((item) => {
    const parsed = schema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Newest first, one entry per id; `first` wins over `rest`. */
export function mergeById<T extends { id: string }>(first: readonly T[], rest: readonly T[], at: (item: T) => string, max = MAX_ITEMS): T[] {
  const seen = new Map<string, T>();
  for (const item of [...first, ...rest]) if (!seen.has(item.id)) seen.set(item.id, item);
  return [...seen.values()].sort((a, b) => at(b).localeCompare(at(a))).slice(0, max);
}

/** First and latest value of each negotiation category, oldest to newest. Needs two scored sessions. */
export function categoryTrends(items: readonly NegotiationItem[]) {
  const scored = items.filter((item) => item.categories).sort((a, b) => a.endedAt.localeCompare(b.endedAt));
  if (scored.length < 2) return [];
  const first = scored[0].categories!;
  const last = scored[scored.length - 1].categories!;
  return (Object.keys(first) as (keyof typeof first)[]).map((key) => ({ key, label: key.replace("_", " "), from: first[key], to: last[key] }));
}
