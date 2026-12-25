// src/features/path/lib/readiness.ts
/** How hard today should be, from the latest body log. Pure; a simple guide, not a medical measure. */
import type { DayLog } from "../types";

export type Readiness = "unknown" | "normal" | "easy" | "rest";

export function readiness(log: DayLog | null): Readiness {
  if (!log) return "unknown";
  if (log.pain) return "rest";
  // Minutes or a note alone say nothing about how the body is doing.
  if ([log.sleepHours, log.soreness, log.energy, log.stress].every((value) => value === null)) return "unknown";
  const warnings = [
    log.sleepHours !== null && log.sleepHours < 6,
    log.soreness !== null && log.soreness >= 4,
    log.energy !== null && log.energy <= 2,
    log.stress !== null && log.stress >= 4,
  ].filter(Boolean).length;
  if (warnings >= 3) return "rest";
  return warnings >= 1 ? "easy" : "normal";
}
