/** Pure rules for two-minute actions, what helped, patterns and the self-rating. Client-safe. */
import { z } from "zod";
import { FAMILIES, type CheckIn } from "../types";

export const ACTIONS = {
  breathe: { title: "Slow breathing", steps: ["Sit or stand with your feet on the floor.", "Breathe in gently for 4, out for 6. No need for big breaths.", "If you feel dizzy, breathe normally."] },
  ground: { title: "Ground yourself", steps: ["Notice what you are feeling and thinking.", "Breathe out slowly. Press your feet into the floor and stretch your arms.", "Name 5 things you can see and 3 you can hear. Touch something near you."] },
  unhook: { title: "Name it and step back", steps: ["Say to yourself: “Here is a feeling of …” or “Here is a thought that …”.", "Let it be there without arguing with it.", "Give your full attention to what you are doing now."] },
  wait: { title: "Cool down before you act", steps: ["Do not send, say or decide anything yet.", "Step away if you can. Drop your shoulders and breathe out slowly.", "After two minutes, ask: what do I want to be true tomorrow?"] },
  kind: { title: "Speak to yourself as a friend", steps: ["Picture a friend who did or felt the same.", "Say what you would tell them, out loud or in your head.", "Now say the same words to yourself."] },
  reach: { title: "Reach one person", steps: ["Pick one person you trust.", "Send a short message, for example: “Thinking of you. Free for a chat this week?”", "A reply is not the test. Reaching out is."] },
  savour: { title: "Keep what is good", steps: ["Stop for a moment and notice what is going well.", "What did you do that helped it happen?", "Tell someone, or write one line."] },
} as const;
export type ActionId = keyof typeof ACTIONS;
const ACTION_IDS = Object.keys(ACTIONS) as [ActionId, ...ActionId[]];

export type FamilyId = (typeof FAMILIES)[number]["id"];

/** One action for a feeling family and a strength of 1 to 5. */
export function matchAction(family: FamilyId, intensity: number): ActionId {
  const strong = intensity >= 4;
  switch (family) {
    case "angry": return strong ? "wait" : "unhook";
    case "afraid": return "breathe";
    case "sad": return strong ? "ground" : "reach";
    case "ashamed": return "kind";
    case "happy":
    case "calm": return "savour";
    default: return "ground";
  }
}

export const CHANGES = ["better", "same", "worse"] as const;
export type Change = (typeof CHANGES)[number];

const strength = z.number().int().min(1).max(5).nullable();
export const momentSchema = z.object({
  family: z.enum(FAMILIES.map((family) => family.id)).nullable(),
  action: z.enum(ACTION_IDS),
  change: z.enum(CHANGES),
  before: strength,
  after: strength,
});
export type MomentInput = z.input<typeof momentSchema>;

export const changeFrom = (before: number, after: number): Change => (after < before ? "better" : after > before ? "worse" : "same");

const average = (values: number[]) => (values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null);

/** For each action tried: how often it helped, and the usual strength before and after. Most helpful first. */
export function whatHelps(moments: z.output<typeof momentSchema>[]) {
  return ACTION_IDS.flatMap((action) => {
    const tried = moments.filter((m) => m.action === action);
    if (!tried.length) return [];
    const rated = tried.filter((m) => m.before !== null && m.after !== null);
    return [{
      action,
      tried: tried.length,
      better: tried.filter((m) => m.change === "better").length,
      before: average(rated.map((m) => m.before!)),
      after: average(rated.map((m) => m.after!)),
    }];
  }).sort((a, b) => b.better / b.tried - a.better / a.tried || b.tried - a.tried);
}

export const PATTERN_MINIMUM = 10;
const WEEKDAYS = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
const FOUR_WEEKS = 28 * 86_400_000;

function top(values: string[], count = 3) {
  const tally = new Map<string, number>();
  for (const value of values) if (value) tally.set(value, (tally.get(value) ?? 0) + 1);
  return [...tally].sort((a, b) => b[1] - a[1]).slice(0, count).map(([name, times]) => ({ name, times }));
}

/** Counted on the server, no AI. Null until there are enough check-ins. Weekdays are UTC. */
export function patterns(checkIns: CheckIn[], asOf: string) {
  if (checkIns.length < PATTERN_MINIMUM) return null;
  const now = Date.parse(asOf);
  const family = top(checkIns.map((c) => c.family), 1)[0].name;
  const day = top(checkIns.filter((c) => c.family === family).map((c) => String(new Date(c.createdAt).getUTCDay())), 1)[0];
  const age = (c: CheckIn) => now - Date.parse(c.createdAt);
  return {
    total: checkIns.length,
    feelings: top(checkIns.map((c) => c.feeling)),
    needs: top(checkIns.map((c) => c.need)),
    family: FAMILIES.find((f) => f.id === family)!.label,
    day: day.times > 1 ? WEEKDAYS[Number(day.name)] : null,
    recent: average(checkIns.filter((c) => age(c) < FOUR_WEEKS).map((c) => c.intensity)),
    earlier: average(checkIns.filter((c) => age(c) >= FOUR_WEEKS && age(c) < 2 * FOUR_WEEKS).map((c) => c.intensity)),
  };
}

export const RATING_ITEMS = [
  "I notice what I am feeling",
  "I can calm myself when I need to",
  "I listen before I answer",
  "I keep going when progress is slow",
  "I get back up after a setback",
] as const;
export const RATING_LABELS = ["Rarely", "Sometimes", "About half the time", "Often", "Nearly always"] as const;

const text = z.string().trim().max(1000);
export const ratingSchema = z.object({ scores: z.array(z.number().int().min(1).max(5)).length(RATING_ITEMS.length) });
export const noteSchema = z.object({ text: text.min(1) });
export const bounceSchema = z.object({ happened: text.min(1), mine: text, notMine: text, next: text.min(1) });
export type BounceInput = z.input<typeof bounceSchema>;

const stored = { id: z.string(), createdAt: z.string() };
export const innerSchema = {
  moments: momentSchema.extend(stored),
  ratings: ratingSchema.extend(stored),
  notes: noteSchema.extend(stored),
  bounces: bounceSchema.extend({ ...stored, result: text.nullable(), triedAt: z.string().nullable() }),
};
export type InnerKind = keyof typeof innerSchema;
export type Inner = { [K in InnerKind]: z.output<(typeof innerSchema)[K]>[] };

const CAP: Record<InnerKind, number> = { moments: 500, ratings: 60, notes: 200, bounces: 200 };

/** Keeps well-formed records, newest first (as stored), capped. */
export function normalizeInner(value: unknown): Inner {
  const record = typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  const list = <K extends InnerKind>(kind: K) =>
    (Array.isArray(record[kind]) ? (record[kind] as unknown[]) : [])
      .flatMap((item) => {
        const parsed = innerSchema[kind].safeParse(item);
        return parsed.success ? [parsed.data] : [];
      })
      .slice(0, CAP[kind]) as Inner[K];
  return { moments: list("moments"), ratings: list("ratings"), notes: list("notes"), bounces: list("bounces") };
}
