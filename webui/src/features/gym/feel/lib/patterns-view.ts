/** Pure view rules for "What helps me": the lead line, progress to patterns, and the change in strength. No I/O. */
import { PATTERN_MINIMUM, type whatHelps } from "./calm";

export type HelpRow = ReturnType<typeof whatHelps>[number];

/** A skill needs at least this many tries before it can lead the page. Two good tries are not yet a pattern. */
export const LEAD_MIN_TRIES = 3;

export type Lead =
  | { kind: "help"; action: HelpRow["action"]; better: number; tried: number }
  | { kind: "progress"; have: number; need: number }
  | { kind: "ready" };

/** The one thing the page should say first: the strongest skill that has worked, else progress to patterns. */
export function leadFor(helps: HelpRow[], checkIns: number): Lead {
  const strongest = helps.find((item) => item.tried >= LEAD_MIN_TRIES && item.better > 0);
  if (strongest) return { kind: "help", action: strongest.action, better: strongest.better, tried: strongest.tried };
  if (checkIns < PATTERN_MINIMUM) return { kind: "progress", have: checkIns, need: PATTERN_MINIMUM };
  return { kind: "ready" };
}

/** How many of the check-ins needed for patterns are saved, as a whole percentage for a bar. */
export function progressPercent(have: number, need: number): number {
  if (need <= 0) return 100;
  return Math.min(100, Math.max(0, Math.round((have / need) * 100)));
}

/** Plain words for the change in average strength. Lower is not called good or bad. */
export function strengthChange(recent: number | null, earlier: number | null): "lower" | "higher" | "same" | null {
  if (recent === null || earlier === null) return null;
  if (recent < earlier) return "lower";
  if (recent > earlier) return "higher";
  return "same";
}
