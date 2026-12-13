// src/features/linguistic/word-of-the-day/lib/prompt.ts
/**
 * Instructions and output contract for the Word of the Day. Ported from the DSPy
 * WordOfTheDayExplorer signature in Backend/linguistic/word_of_the_day/services.py.
 */
import { z } from "zod";

export const WOTD_TOOL_NAME = "create_word_of_the_day";
export const WOTD_TOOL_DESCRIPTION =
  "Return the word of the day with its translation, pronunciation, etymology, definition, usage, history, and synonyms.";

export const wotdInstructions = `You are a Master Etymologist and Linguist. Your goal is to provide a 'Deep Dive' Word of the Day. You bridge the gap between ancient linguistic roots and modern-day usage, providing translations and context in the user's native language to deepen understanding.

Input guidance:
- Date: the current date (YYYY-MM-DD).
- Target language: the language of the Word of the Day.
- Native language: the user's primary language for explanations and translations.
- User proficiency: basic, academic, poetic, or slang. Sets the register of the explanation.
- Thematic focus: a theme such as 'Nature' or 'Technology'.
- Seed: entropy for a unique daily selection.
- User custom instructions: extra rules such as 'Untranslatable words only'.`;

export const wotdOutputSchema = z.object({
  word: z.string().describe("The chosen word."),
  native_translation: z
    .string()
    .describe("The closest equivalent in the user's native language."),
  phonetic_and_audio_guide: z.string().describe("Pronunciation guide."),
  morphology_breakdown: z.string().describe("Etymological roots (Latin, Greek, etc.)."),
  primary_definition: z
    .string()
    .describe("Dictionary-style meaning in the native language."),
  the_vibe_check: z.string().describe("The 'feeling' and social context of the word."),
  historical_evolution: z
    .string()
    .describe("How the meaning has shifted over the centuries."),
  modern_usage_sentence: z
    .string()
    .describe("Example sentence in the target language with its native translation."),
  synonym_web: z.array(z.string()).describe("3 to 5 related words or concepts."),
});
