/** The Body area: sleep times, water, plate habits, movement and self-checks. Client-safe. */
import { z } from "zod";
import { isDayKey } from "../tools/food-diary/lib/days";

const day = z.string().refine(isDayKey, "Pick a real date.");
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time such as 22:30.");

export const AGE_GROUPS = ["adult", "teen"] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

export const SleepSchema = z.object({
  /** The day the person woke up. */
  date: day,
  bed: clock,
  wake: clock,
  quality: z.number().int().min(1).max(5).nullable(),
});
export type SleepNight = z.infer<typeof SleepSchema>;

export const SettingsSchema = z.object({ age: z.enum(AGE_GROUPS), bedtime: clock.nullable() });
export type BodySettings = z.infer<typeof SettingsSchema>;

export const MOVE_KINDS = ["walk", "cardio", "strength", "mobility"] as const;
export type MoveKind = (typeof MOVE_KINDS)[number];

export const MoveSchema = z.object({
  date: day,
  kind: z.enum(MOVE_KINDS),
  minutes: z.number().int().min(1).max(600),
  /** Optional sets, such as "Wall push-up", 3 sets of 8. */
  exercise: z.string().trim().max(40).optional(),
  sets: z.number().int().min(1).max(20).optional(),
  reps: z.number().int().min(1).max(200).optional(),
});
export type MoveInput = z.infer<typeof MoveSchema>;
export type Move = MoveInput & { id: string };

export const CHECK_ITEMS = [
  { id: "pushups", label: "Wall or floor push-ups with good form", hint: "Stop when your form changes. 0 is a fine answer.", unit: "reps", max: 200, better: "higher" },
  { id: "sit-stand", label: "Stand up from a chair in 30 seconds", hint: "Arms crossed, stand fully, sit with control.", unit: "times", max: 60, better: "higher" },
  { id: "walk", label: "Brisk walk before you need to stop", hint: "Brisk means you can talk but not sing. Stop at 30.", unit: "minutes", max: 180, better: "higher" },
  { id: "toe-reach", label: "Toe reach, sitting or standing", hint: "0 above the knees, 1 knees, 2 shins, 3 toes. No bouncing.", unit: "0 to 3", max: 3, better: "higher" },
  { id: "shoulder-reach", label: "Arms overhead against a wall", hint: "0 hard to raise, 1 to shoulder height, 2 nearly to the wall, 3 touching with back flat.", unit: "0 to 3", max: 3, better: "higher" },
  { id: "squat-hold", label: "Deep squat hold, holding a support if you like", hint: "Only as low as is comfortable.", unit: "seconds", max: 600, better: "higher" },
] as const;
export type CheckId = (typeof CHECK_ITEMS)[number]["id"];

export const CheckSchema = z.object({
  date: day,
  results: z.partialRecord(z.enum(CHECK_ITEMS.map((item) => item.id) as [CheckId, ...CheckId[]]), z.number().int().min(0).max(600)),
});
export type BodyCheck = z.infer<typeof CheckSchema>;

export const PLATE_HABITS = [
  { id: "veg", label: "Vegetables or fruit at two meals" },
  { id: "wholegrain", label: "A wholegrain or high-fibre starch" },
  { id: "protein", label: "Beans, fish, eggs, meat or another protein food" },
  { id: "water-first", label: "Water or a low-sugar drink with meals" },
] as const;

/** Steps for the hour before bed. Ticks are kept per day. */
export const WIND_DOWN = [
  { id: "screens", label: "Screens away" },
  { id: "lights", label: "Lights low" },
  { id: "room", label: "Room cool, dark and quiet" },
  { id: "tomorrow", label: "Tomorrow's things ready" },
  { id: "calm", label: "Something calm: read, stretch or breathe" },
] as const;
export type WindDownId = (typeof WIND_DOWN)[number]["id"];

export const WindDownSchema = z.object({
  date: day,
  ids: z.array(z.enum(WIND_DOWN.map((step) => step.id) as [WindDownId, ...WindDownId[]])),
});
export type WindDownDay = z.infer<typeof WindDownSchema>;

export const EXPERIMENTS = [
  { id: "no-phone", label: "No phone in bed" },
  { id: "same-wake", label: "Get up at the same time" },
  { id: "no-late-caffeine", label: "No caffeine after lunch" },
  { id: "wind-down", label: "30 quiet minutes before bed" },
] as const;

export interface Experiment {
  id: string;
  start: string;
  done: string[];
}

export interface BodyDoc {
  settings: BodySettings;
  nights: SleepNight[];
  experiment: Experiment | null;
  water: { date: string; glasses: number }[];
  plate: { date: string; ids: string[] }[];
  moves: Move[];
  checks: BodyCheck[];
  windDown: WindDownDay[];
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
