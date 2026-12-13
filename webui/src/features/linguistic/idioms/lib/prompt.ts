// src/features/linguistic/idioms/lib/prompt.ts
/**
 * Instructions and output contract for the Idioms lesson. Ported from the DSPy
 * IdiomsHelper signature in Backend/linguistic/idioms/services.py. Field order
 * is the order the model writes the fields (rationale first).
 */
import { z } from "zod";

export const IDIOM_TOOL_NAME = "create_idiom_lesson";
export const IDIOM_TOOL_DESCRIPTION =
  "Return one idiom lesson: the idiom, its pronunciation, meaning, context, equivalent, dialogue, and practice prompt.";

export const idiomInstructions = `You are an Expert Polyglot and Philologist. Your mission is to help users master idiomatic expressions across different languages. Use the 'seed' to rotate through different idioms for the same topic. Incorporate the 'custom_user_request' to tailor the tone, complexity, or specific niche.

Input guidance:
- Target language: the language the user wants to learn (for example Spanish or Mandarin).
- User proficiency: the user's current level.
- Theme or keyword: the general topic (for example 'Time', 'Money', 'Health').
- Native language: the language to use for explanations.
- Seed: a unique string that makes the idiom selection varied.
- Custom user request: preferences such as 'make it funny' or 'business context only'.`;

export const idiomOutputSchema = z.object({
  rationale: z
    .string()
    .describe("Reasoning for selecting this specific idiom based on the seed and user request."),
  idiom_in_target_language: z.string().describe("The idiom written in the target language."),
  phonetic_pronunciation: z.string().describe("How to say it (IPA or phonetic spelling)."),
  figurative_meaning: z.string().describe("The actual meaning interpreted in the native language."),
  cultural_context: z
    .string()
    .describe("The 'Why' and 'When': historical origin or social setting."),
  equivalent_in_native_language: z
    .string()
    .describe("A matching idiom in the user's native tongue."),
  dialogue_scenario: z.string().describe("A short script showing the idiom in use."),
  practice_prompt: z
    .string()
    .describe("A question asking the user to use the idiom in a new sentence."),
});
