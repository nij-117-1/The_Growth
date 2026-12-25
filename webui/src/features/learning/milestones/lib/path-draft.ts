/** Turns a My Path checkpoint into a milestone draft the learner can edit later. Pure. */
import { LIMITS, type MilestoneDraft } from "../types";

export function pathDraft(checkpoint: string, field: string): MilestoneDraft {
  const text = checkpoint.trim();
  return {
    title: text.slice(0, LIMITS.title).trim(),
    skill: field.trim().slice(0, LIMITS.skill),
    // A criterion needs at least 10 characters.
    criterion: (text.length < 10 ? `Can show this: ${text}` : text).slice(0, LIMITS.criterion),
    verification: "self-check",
  };
}
