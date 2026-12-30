// src/features/practice/interview/lib/cv-prefill.ts
/**
 * Turns the CV Builder's content into the candidate fields of the interview setup: the name, and the
 * summary and experience as one background note that fits the setup field. Pure, so it can be tested.
 */
import type { Cv } from "@/features/career/types";

/** The setup field's limit (see InterviewSetupSchema). */
export const CV_EXPERIENCE_LIMIT = 1000;
const NAME_LIMIT = 200;

export interface CvPrefill {
  name: string;
  experience: string;
}

/** Cuts at the last space before the limit, so no word is split. */
function clip(text: string, limit: number): string {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const space = cut.lastIndexOf(" ");
  return (space > limit * 0.6 ? cut.slice(0, space) : cut).trimEnd();
}

/** Null when the CV has no summary or experience yet, so there is nothing to offer. */
export function cvPrefill(cv: Cv | null | undefined): CvPrefill | null {
  if (!cv) return null;
  const joined = [cv.summary, cv.experience]
    .map((text) => text.trim())
    .filter((text) => text.length > 0)
    .join("\n\n");
  if (joined.length === 0) return null;
  return {
    name: cv.name.trim().slice(0, NAME_LIMIT),
    experience: clip(joined, CV_EXPERIENCE_LIMIT),
  };
}
