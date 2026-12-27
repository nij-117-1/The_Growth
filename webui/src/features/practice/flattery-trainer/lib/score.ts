// src/features/practice/flattery-trainer/lib/score.ts
/** Pure scoring helpers. The overall score is computed here, so it always matches its parts. Client-safe. */
import type { Feeling, Report } from "./schemas";

export const SCORE_PARTS = [
  { key: "specific", label: "Specific" },
  { key: "believable", label: "Believable" },
  { key: "fitting", label: "Fits the moment" },
  { key: "about_them", label: "About them" },
] as const;

export const FEELING_LABELS: Record<Feeling, string> = {
  warmed: "Warmed",
  neutral: "Politely unmoved",
  suspicious: "Suspicious",
};

/** Average of the four parts, to one decimal. */
export function overallScore(report: Pick<Report, "specific" | "believable" | "fitting" | "about_them">): number {
  const total = SCORE_PARTS.reduce((sum, part) => sum + report[part.key], 0);
  return Math.round((total / SCORE_PARTS.length) * 10) / 10;
}

/** "+2", "-1" or "same", for comparing a retry with the attempt before it. */
export function scoreChange(now: number, before: number): string {
  const change = Math.round((now - before) * 10) / 10;
  if (change === 0) return "same";
  return change > 0 ? `+${change}` : String(change);
}
