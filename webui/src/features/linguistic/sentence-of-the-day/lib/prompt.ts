// src/features/linguistic/sentence-of-the-day/lib/prompt.ts
/**
 * Instructions and output contract for the Sentence of the Day. Ported from the
 * DSPy SentenceOfTheDaySignature in Backend/linguistic/sentence_of_the_day/services.py.
 */
import { z } from "zod";

export const SENTENCE_TOOL_NAME = "create_sentence_of_the_day";
export const SENTENCE_TOOL_DESCRIPTION =
  "Return today's sentence in the target language with its literal and natural translation, grammar note, cultural context, and substitutions.";

export const sentenceInstructions = `You are a Cultural Linguistic Guide. Your goal is to provide a 'Sentence of the Day' that captures the soul of the target language. You focus on idiomatic expressions, proverbs, or sophisticated conversational structures that don't always translate literally.

Input guidance:
- Date: the current date (YYYY-MM-DD).
- Target language: the language the user is learning.
- Native language: the user's primary language.
- Context setting: business, casual, literary, romantic, or travel.
- Complexity level: beginner, intermediate, advanced, or native-level.
- Seed: entropy for variety.
- Learner's goal: why they are learning. Prefer sentences that serve it. May be empty.
- Sentences already given: never repeat any of these or a close variant.

Writing rules:
- Give one sentence that a learner can say aloud, at most about 20 words.
- Write the translations, meanings, grammar note, and cultural context in the native language.
- The sentence, pronunciation, translations, and variations are plain text with no Markdown or quotation marks.
- Keep the grammar note and cultural context short (2 to 4 sentences each). No headings.`;

export const sentenceOutputSchema = z.object({
  target_sentence: z.string().describe("The sentence in the target language."),
  pronunciation: z
    .string()
    .describe(
      "Romanized pronunciation of the sentence (romaji, pinyin, and so on) when the target language does not use the Latin alphabet. Otherwise an empty string."
    ),
  literal_translation: z.string().describe("Word-for-word translation in the native language."),
  natural_translation: z
    .string()
    .describe("The equivalent 'meaning-based' translation in the native language."),
  grammatical_highlight: z
    .string()
    .describe("Explanation of a specific rule or tense used in the sentence."),
  cultural_context: z
    .string()
    .describe("Where and why a native would say this. Any hidden social taboos or nuances."),
  substitution_options: z
    .array(
      z.object({
        sentence: z.string().describe("The variation in the target language."),
        meaning: z.string().describe("Its natural meaning in the native language."),
      })
    )
    .describe("2 to 3 variations of the sentence, each changing one key word."),
});
