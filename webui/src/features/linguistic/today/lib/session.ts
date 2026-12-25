/** Pure rules for Today's Session: which place to learn, and how the saved progress moves on. */
import { z } from "zod";
import type { Place } from "../../shared/places";
import type { PracticeEntry } from "../../memory/types";
import { LessonSchema, OpeningSchema, ReplySchema } from "./schemas";

export const SCENE_TURNS = 3;
export const REVIEW_MAX = 10;
/** An unfinished session older than this is yesterday's, so a new one starts. */
const SESSION_HOURS = 18;
const PLACE_ACTIVITIES = new Set(["situation", "trainer"]);

/** The first place never practised; when all have been, the one practised longest ago. */
export function pickPlace(places: readonly Place[], practice: readonly PracticeEntry[]): Place {
  const lastAt = new Map<string, number>();
  for (const entry of practice) {
    if (!PLACE_ACTIVITIES.has(entry.activity)) continue;
    const at = Date.parse(entry.lastAt) || 0;
    lastAt.set(entry.topic, Math.max(at, lastAt.get(entry.topic) ?? 0));
  }
  const fresh = places.find((place) => !lastAt.has(place.id));
  return fresh ?? [...places].sort((a, b) => lastAt.get(a.id)! - lastAt.get(b.id)!)[0];
}

export const STEPS = ["review", "learn", "scene", "done"] as const;
export type Step = (typeof STEPS)[number];

export const SessionSchema = z.object({
  startedAt: z.string(),
  placeId: z.string(),
  step: z.enum(STEPS),
  reviewed: z.number().int().min(0),
  lesson: LessonSchema.nullable(),
  opening: OpeningSchema.nullable(),
  turns: z.array(z.object({ learner: z.string(), reply: ReplySchema })).max(SCENE_TURNS),
  recorded: z.boolean(),
});
export type Session = z.infer<typeof SessionSchema>;

export function newSession(placeId: string, asOf: string, dueCount: number): Session {
  return {
    startedAt: asOf,
    placeId,
    step: dueCount > 0 ? "review" : "learn",
    reviewed: 0,
    lesson: null,
    opening: null,
    turns: [],
    recorded: false,
  };
}

/** The saved session, or null when there is none, it is damaged, or it is too old. */
export function currentSession(raw: unknown, asOf: string): Session | null {
  const parsed = SessionSchema.safeParse(raw);
  if (!parsed.success) return null;
  const age = Date.parse(asOf) - Date.parse(parsed.data.startedAt);
  return age < SESSION_HOURS * 3_600_000 ? parsed.data : null;
}

export function nextStep(step: Step): Step {
  return STEPS[Math.min(STEPS.indexOf(step) + 1, STEPS.length - 1)];
}

/** Whether there is anything to record: skipping every step is not practice. */
export function practised(session: Session): boolean {
  return session.lesson !== null || session.turns.length > 0;
}

const bare = (text: string) => text.normalize("NFKC").toLocaleLowerCase().replace(/[\p{P}\p{Z}\s]/gu, "");

/** A correction that only changes punctuation or spacing is not a mistake. */
export function isMistake(message: string, correction: string, correct: boolean): boolean {
  return !correct && bare(correction) !== "" && bare(correction) !== bare(message);
}
