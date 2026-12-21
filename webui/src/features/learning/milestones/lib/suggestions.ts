// src/features/learning/milestones/lib/suggestions.ts
/**
 * Pure parts of the AI milestone suggestion: the zod schema the model must fill in, the
 * order rule (reasoning before any difficulty rating), the instructions per subject kind,
 * and the clean-up of the model's answer. No "server-only", so it is testable in plain Node.
 */
import { z } from "zod";
import { LIMITS, VERIFICATION_METHODS, type MilestoneSuggestion, type SuggestionBatch } from "../types";

export const SuggestionSchema = z.object({
  /** Written first: how the steps build on each other and why in this order. */
  progression_reasoning: z.string(),
  /** Safety guidance for the progression. An empty string for subjects with no physical risk. */
  safety_note: z.string(),
  milestones: z
    .array(
      z.object({
        title: z.string(),
        /** An observable "can do" statement. */
        criterion: z.string(),
        verification: z.enum(VERIFICATION_METHODS),
        /** Why this step sits here. Written before the difficulty. */
        why: z.string(),
        /** 1 (easiest) to 5 (hardest). Chosen after the reasoning. */
        difficulty: z.number().int().min(1).max(5),
      }),
    )
    .min(LIMITS.minSuggestions)
    .max(LIMITS.maxSuggestions),
});
export type SuggestionOutput = z.infer<typeof SuggestionSchema>;

/** Every reasoning key comes before every numeric key in the model's answer. */
export const SUGGESTION_ORDER = { reasoning: ["progression_reasoning", "why"], numeric: ["difficulty"] } as const;

const BASE = `You are a learning coach who turns a skill into a ladder of observable level-up milestones.
Write ${LIMITS.minSuggestions} to ${LIMITS.maxSuggestions} milestones, ordered from first to last, each one a clear step up from the one before.
Every criterion is an observable "can do" statement that another person could watch or check, for example "Can hold a 3-round pad session with correct guard" or "Can draw a head in proportion from three angles". Never write vague goals such as "understand X" or "be good at Y".
Pick the verification method that fits each milestone: self-check, coach (a coach or teacher signs it off), test (a quiz or test), or portfolio (a piece of work kept as evidence).
Do not repeat milestones the learner already has. Match the learner's level, time and limits from the subject context when it is given.`;

const BY_KIND: Record<string, string> = {
  physical: `This is a physical subject. Build a safety-minded progression: technique and control before speed, load or intensity. Put the basics of safe form first. Respect any injury or limit in the learner's constraints. Use "coach" verification for every milestone where form or injury risk matters, and say plainly in safety_note that a qualified coach should verify form, and that the learner should stop if something hurts.`,
  creative: `This is a creative subject. Favour "portfolio" verification: each milestone should produce a finished piece or recording that can be kept as evidence. Make the criterion describe what the piece shows.`,
  mixed: `This subject mixes knowledge with physical or creative practice. Use "coach" verification where physical form matters (and say in safety_note that a coach should verify form), "portfolio" for pieces of work, and "test" or "self-check" for knowledge.`,
  knowledge: `This is a knowledge subject. Mix "test" and "self-check" with "portfolio" for applied work. safety_note may be an empty string.`,
};

export function suggestionInstructions(kind: string | undefined): string {
  return `${BASE}\n\n${BY_KIND[kind ?? "knowledge"] ?? BY_KIND.knowledge}

Fields:
- progression_reasoning: How the steps build on each other and why this order. Write this first.
- safety_note: Safety guidance, or an empty string when there is no physical risk.
- milestones: The ordered list. For each: title (short), criterion (an observable "can do" statement), verification, why (why this step sits here), then difficulty (1 easiest to 5 hardest, chosen after the reasoning).`;
}

export interface SuggestionContext {
  skill: string;
  treeId?: string;
  nodeId?: string;
}

function clean(value: string, max: number): string {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

/**
 * Turns the validated model output into editable suggestions: trims and bounds the text,
 * drops empty and duplicate titles (and titles the learner already has), keeps the model's
 * order, and caps the list. The skill and tree link come from the request, not the model.
 */
export function normalizeSuggestions(
  output: SuggestionOutput,
  context: SuggestionContext,
  existingTitles: readonly string[] = [],
): SuggestionBatch {
  const seen = new Set(existingTitles.map((t) => t.trim().toLowerCase()));
  const suggestions: MilestoneSuggestion[] = [];
  for (const m of output.milestones) {
    const title = clean(m.title, LIMITS.title);
    const criterion = clean(m.criterion, LIMITS.criterion);
    const key = title.toLowerCase();
    if (!title || criterion.length < 10 || seen.has(key)) continue;
    seen.add(key);
    suggestions.push({
      title,
      skill: clean(context.skill, LIMITS.skill),
      ...(context.treeId ? { treeId: context.treeId } : {}),
      ...(context.treeId && context.nodeId ? { nodeId: context.nodeId } : {}),
      criterion,
      verification: m.verification,
      why: clean(m.why, LIMITS.criterion),
      difficulty: Math.min(5, Math.max(1, Math.round(m.difficulty))),
    });
    if (suggestions.length >= LIMITS.maxSuggestions) break;
  }
  return {
    reasoning: output.progression_reasoning.trim(),
    safetyNote: output.safety_note.trim(),
    suggestions,
  };
}
