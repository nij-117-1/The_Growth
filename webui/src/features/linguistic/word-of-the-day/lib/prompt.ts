// src/features/linguistic/word-of-the-day/lib/prompt.ts
/**
 * Instructions and output contract for the Word of the Day. Ported from the DSPy
 * WordOfTheDayExplorer signature in Backend/linguistic/word_of_the_day/services.py.
 */
import { z } from "zod";

export const WOTD_TOOL_NAME = "create_word_of_the_day";
export const WOTD_TOOL_DESCRIPTION =
  "Return the word of the day with its reading, pronunciation, meaning, example, etymology, history, and synonyms.";

export const wotdInstructions = `You are an etymologist and language teacher. Choose one real, useful Word of the Day in the target language and explain it to a learner.

Input guidance:
- Target language: the language of the word and of the example sentence.
- Native language: write every explanation and translation in this language.
- Word style: basic, academic, poetic, or slang. Choose a word of that kind.
- Thematic focus: the theme the word belongs to.
- Learner's CEFR level: the word and its example must be useful and understandable at this level. This matters more than the word style: at A1 and A2 choose a common everyday word, never a rare or literary one.
- Learner's goal: why they are learning. Prefer words that serve it.
- Words already given: never choose any of these again.
- User custom instructions: the learner's preference about which word to pick, such as "untranslatable words only". Follow it when it is about choosing or explaining the word.

Writing rules:
- Keep each field short: one to three sentences of plain text. No headings and no bold text.
- Write the word in its native script.
- If the origin is uncertain, say so instead of inventing roots.`;

export const wotdOutputSchema = z.object({
  word: z.string().describe("The chosen word, in the target language's script. The word only."),
  reading: z
    .string()
    .describe("Romanized reading for non-Latin scripts, such as komorebi. Empty for Latin scripts."),
  native_translation: z.string().describe("The closest short equivalent in the native language."),
  phonetic_and_audio_guide: z
    .string()
    .describe("How to say it: syllables and stress, using native-language sounds."),
  primary_definition: z.string().describe("Dictionary-style meaning in the native language."),
  example_sentence: z
    .string()
    .describe("One natural sentence in the target language that uses the word. The sentence only."),
  example_translation: z.string().describe("The example sentence in the native language."),
  the_vibe_check: z.string().describe("When people use it, and how it feels or sounds."),
  morphology_breakdown: z.string().describe("The parts and roots the word is built from."),
  historical_evolution: z.string().describe("How the meaning has shifted over time."),
  synonym_web: z.array(z.string()).describe("3 to 5 related words, each with a short gloss."),
});

export const PRACTICE_TOOL_NAME = "review_practice_sentence";
export const PRACTICE_TOOL_DESCRIPTION =
  "Return feedback on the learner's sentence, a natural version of it, and a verdict.";

export const practiceInstructions = `You are a kind, precise language teacher. The learner wrote a sentence to practise one word.
Check that the word is used with the right meaning and that the sentence is grammatical and natural in the target language.
Write the feedback in the native language. Be specific and brief. If the sentence is already good, repeat it unchanged as the corrected sentence.`;
