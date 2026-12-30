/** Pure rules for the ten-minute wait: the countdown, the record kept in this tab, and what a choice saves. Client-safe. */
import { z } from "zod";
import { changeFrom, type Change } from "./calm";

export const WAIT_SECONDS = 600;
export const WAIT_CHOICES = ["send", "change", "drop"] as const;
export type WaitChoice = (typeof WAIT_CHOICES)[number];
export type WaitPhase = "write" | "waiting" | "done";

const strength = z.number().int().min(1).max(5).nullable();
export const waitRecordSchema = z.object({
  text: z.string().max(2000),
  endAt: z.number().int().positive(),
  before: strength,
  after: strength,
  choice: z.enum(WAIT_CHOICES).nullable(),
});
export type WaitRecord = z.output<typeof waitRecordSchema>;

/** Reads the stored record. Anything unreadable counts as no record. */
export function parseWaitRecord(raw: string | null): WaitRecord | null {
  if (!raw) return null;
  try {
    const parsed = waitRecordSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Whole seconds left, between 0 and the full wait. */
export function secondsLeft(endAt: number, now: number): number {
  return Math.min(WAIT_SECONDS, Math.max(0, Math.ceil((endAt - now) / 1000)));
}

/** m:ss, for example 9:05. */
export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** Write before parking; waiting until the end time; done once the time is up or a choice is made. */
export function phaseOf(record: WaitRecord | null, now: number): WaitPhase {
  if (!record) return "write";
  if (record.choice === null && now < record.endAt) return "waiting";
  return "done";
}

export type WaitOutcome = { kind: "moment"; change: Change; before: number; after: number } | { kind: "drill" };

/**
 * A final choice (send or drop) with both strengths becomes a calm moment, so it shows in the record.
 * "Change it" starts another wait, so it is only a drill record. Missing strengths also give a drill.
 */
export function outcomeOf(choice: WaitChoice, before: number | null, after: number | null): WaitOutcome {
  if (choice === "change" || before === null || after === null) return { kind: "drill" };
  return { kind: "moment", change: changeFrom(before, after), before, after };
}
