// src/features/practice/visual-feedback/lib/validate.ts
/** Form checks shared by the browser (fast feedback) and the Server Action (the real check). Pure. */
import { MASTER_SUBJECT_LEVELS, type MasterSubjectLevel } from "../../../master-subject/types"; // relative so plain-Node tests can load it
import { FOCUS_MAX, SKILL_MAX, THUMBNAIL_MAX_CHARS, type FeedbackInput } from "../types";
import { isSafeThumbnail } from "./image-check";

export function validateInput(raw: unknown): { ok: true; value: FeedbackInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "The request was empty." };
  const r = raw as Record<string, unknown>;
  const skill = typeof r.skill === "string" ? r.skill.trim() : "";
  const focus = typeof r.focus === "string" ? r.focus.trim() : "";
  if (!skill) return { ok: false, error: "Say what the image shows, for example \"figure drawing\"." };
  if (skill.length > SKILL_MAX) return { ok: false, error: `Keep "what the image shows" under ${SKILL_MAX} characters.` };
  if (focus.length > FOCUS_MAX) return { ok: false, error: `Keep the feedback request under ${FOCUS_MAX} characters.` };
  const level = (MASTER_SUBJECT_LEVELS as readonly unknown[]).includes(r.level) ? (r.level as MasterSubjectLevel) : null;
  if (!level) return { ok: false, error: "Choose your level." };
  const thumbnail = isSafeThumbnail(r.thumbnail, THUMBNAIL_MAX_CHARS) ? r.thumbnail : "";
  const rubric = r.rubric === "creative" || r.rubric === "physical" || r.rubric === "generic" ? r.rubric : undefined;
  return { ok: true, value: { skill, focus, level, thumbnail, ...(rubric ? { rubric } : {}) } };
}
