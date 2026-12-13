// src/features/linguistic/lesson/lib/prompt.ts
/**
 * Instructions and output contract for the scaffolded language lesson. Ported
 * from the DSPy LanguageLessonGenerator signature in
 * Backend/linguistic/lesson/services.py. The output keeps the Python field
 * names; the action maps them to LessonResponse.
 */
import { z } from "zod";

export const LESSON_TOOL_NAME = "create_language_lesson";
export const LESSON_TOOL_DESCRIPTION =
  "Return one scaffolded language lesson: header, comparison, deep dive, vocabulary, tiered practice, cultural nuance, and homework.";

export const lessonInstructions = `You are an AI Polyglot Tutor. Your goal is to create a scaffolded learning experience by bridging the gap between the user's native language and their target language. Use the 'seed' to randomize vocabulary selection and 'user_custom_instruction' to wrap the lesson in a specific narrative or thematic shell (e.g., 'Interstellar Travel', 'Cooking', 'Classical Music').

Input guidance:
- Native language: the user's primary language, used for explanations and comparisons.
- Target language: the language the user is currently learning.
- Current level: the CEFR proficiency level.
- Last lesson summary: a brief recap of earlier concepts, to keep the lesson continuous. May be empty.
- Learning focus: Grammar, Vocabulary, Conversation, Culture, or Pronunciation.
- Complexity weight: sets the depth of the explanation and the number of exercises.
- Seed: a random string that makes the examples varied.
- User custom instruction: thematic constraints such as 'Cyberpunk setting', 'Business formal', or 'Nature metaphors'.`;

const vocabularyItem = z.object({
  word: z.string().describe("The word in the target language."),
  ipa: z.string().describe("International Phonetic Alphabet transcription."),
  translation: z.string().describe("Translation in the native language."),
  example: z.string().describe("A thematic example sentence."),
});

export const lessonOutputSchema = z.object({
  lesson_header: z
    .string()
    .describe("A creative title combining the target language and the custom theme."),
  comparative_analysis: z
    .string()
    .describe("Explanation of how this concept differs from or relates to the user's native language."),
  concept_deep_dive: z
    .string()
    .describe(
      "The core lesson content, explained clearly in the native language but using target language terminology.",
    ),
  thematic_vocabulary: z
    .array(vocabularyItem)
    .describe("List of 5 to 10 words in the target language, each with the word, IPA, translation, and a thematic example sentence."),
  practice_suite: z
    .array(z.string())
    .describe("A set of tiered exercises: 1. Recognition, 2. Transformation, 3. Creative Production."),
  cultural_nuance: z
    .string()
    .describe("An 'Insider Tip' about how native speakers actually use this concept in real life."),
  homework_mission: z
    .string()
    .describe("A real-world 'challenge' for the user to complete outside the app."),
});
