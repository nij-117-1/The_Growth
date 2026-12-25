/** Decision journal: write a real choice and what you expect, then check later. Pure. */
import { isDateKey } from "../../../tools/tasks/lib/dates";

export const SURE = [50, 60, 70, 80, 90, 99] as const;
export const OUTCOMES = ["yes", "partly", "no"] as const;
export type Outcome = (typeof OUTCOMES)[number];
export const OUTCOME_LABELS: Record<Outcome, string> = { yes: "As I expected", partly: "Partly", no: "Not as I expected" };
export const TEXT_MAX = 1000;
export const DECISION_LIMIT = 200;

export interface Decision {
  id: string;
  createdAt: string;
  choice: string;
  options: string;
  expect: string;
  /** Imagine it went badly: why? */
  risk: string;
  sure: number;
  /** YYYY-MM-DD */
  followUp: string;
  result: { at: string; what: string; outcome: Outcome } | null;
}

export function normalizeDecisions(value: unknown): Decision[] {
  if (!Array.isArray(value)) return [];
  return (value as Partial<Decision>[])
    .filter((d): d is Decision => Boolean(d) && typeof d?.id === "string" && typeof d.choice === "string" && typeof d.expect === "string" && isDateKey(d.followUp))
    .slice(0, DECISION_LIMIT);
}

export const isReady = (d: Decision, today: string) => d.result === null && d.followUp <= today;
