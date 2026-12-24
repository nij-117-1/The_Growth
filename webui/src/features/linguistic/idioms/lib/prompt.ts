// src/features/linguistic/idioms/lib/prompt.ts
/**
 * Instructions and output contract for the Idioms lesson and its practice check.
 * Ported from the DSPy IdiomsHelper signature in Backend/linguistic/idioms/services.py.
 * Field order is the order the model writes the fields (rationale first).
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
- Custom user request: preferences such as 'make it funny' or 'business context only'.
- Idioms to avoid: idioms the learner has already seen or saved. Do not choose any of them or a close variant.

Quality rules:
- Choose a real idiom that native speakers actually use today. Never invent one or translate one from another language.
- Match the dialogue's difficulty to the user's proficiency.
- Write every field as plain text. No Markdown: no headings, asterisks, or bullet points.
- dialogue_scenario: 4 to 6 lines in the target language, one turn per line, written as "Name: what they say".
- dialogue_translation: the same lines in the same order, in the native language.
- equivalent_in_native_language: if the native language has no matching idiom, say the closest plain expression and that it is not an idiom.`;

export const IDIOM_PRACTICE_TOOL_NAME = "grade_idiom_use";
export const IDIOM_PRACTICE_TOOL_DESCRIPTION =
  "Return feedback on the learner's sentence, a natural version that uses the idiom, and whether the idiom is used correctly.";

export const idiomPracticeInstructions = `You are a friendly language coach. The learner wrote one sentence that tries to use an idiom.

- Decide whether the idiom is used with its real meaning and the sentence is grammatical in the target language.
- Write short, encouraging feedback in the native language: one or two sentences on what worked and what to change.
- If the sentence is not in the target language, say so in the feedback.
- Give a natural version of the sentence in the target language that uses the idiom, even if the learner's sentence was already correct.
- Set uses_idiom_correctly to true only when the idiom is used with its real meaning and the sentence is grammatical.`;

export const idiomPracticeOutputSchema = z.object({
  feedback: z.string().describe("Short, encouraging feedback in the native language."),
  improved_sentence: z
    .string()
    .describe("A natural sentence in the target language that uses the idiom correctly."),
  uses_idiom_correctly: z
    .boolean()
    .describe("True only if the idiom has its real meaning and the sentence is grammatical."),
});

export const idiomOutputSchema = z.object({
  rationale: z
    .string()
    .describe("Reasoning for selecting this specific idiom based on the seed and user request."),
  idiom_in_target_language: z.string().describe("The idiom written in the target language."),
  literal_meaning: z.string().describe("Word-for-word translation of the idiom into the native language."),
  phonetic_pronunciation: z.string().describe("How to say it (IPA or phonetic spelling)."),
  figurative_meaning: z.string().describe("The actual meaning interpreted in the native language."),
  cultural_context: z
    .string()
    .describe("The 'Why' and 'When': historical origin or social setting."),
  equivalent_in_native_language: z
    .string()
    .describe("A matching idiom in the user's native tongue."),
  dialogue_scenario: z
    .string()
    .describe("A short script in the target language showing the idiom in use, one 'Name: line' per line."),
  dialogue_translation: z.string().describe("The script translated into the native language, line by line."),
  practice_prompt: z
    .string()
    .describe("A question, in the native language, asking the user to use the idiom in a new sentence."),
});
