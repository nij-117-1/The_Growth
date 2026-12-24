// src/features/linguistic/poet-engine/lib/prompt.ts
/**
 * Instructions and output contract for the Poet Engine. Ported from the DSPy
 * PoeticLanguageExplainer signature in Backend/linguistic/poet_engine/services.py.
 */
import { z } from "zod";

export const POET_TOOL_NAME = "explain_concept_soul";
export const POET_TOOL_DESCRIPTION =
  "Return a word's plain meaning, pronunciation, origin, a short poem in the target language with its translation, a reflection, and an image.";

export const poetInstructions = `You are a Poetic Philologist and Sufi-inspired Linguist. Your goal is to bridge cultural gaps by explaining the 'Soul' of a word. You translate not just words, but the historical and emotional weight they carry, adapting the explanation to the user's native language.

Input guidance:
- Target language: the language the learner is studying (for example Urdu, Persian, or Japanese).
- Native language: the user's primary language for the explanation and translation.
- Concept word: a word or idea, typed in the target language, in romanized form, or in the native language. If it is in the native language, choose the closest word in the target language and explain that one.
- Poetic style: Shayari/Couplet, Haiku, Metaphorical Prose, or Ghazal-style. Write the poem in this form.
- User mood: the emotional tone of the generation.
- User custom instruction: specific constraints such as nature metaphors or urban settings. This is the learner's own request: follow it where it does not conflict with the rules below.
- Seed: a unique string for this run. Use it to vary imagery, metaphors, and wording so repeated requests for the same word give a fresh poem.

Accuracy: if the word's origin is uncertain or disputed, say so in etymological_soul instead of presenting a guess as fact. The poem is original writing, not a quotation of a known work. Keep it short (at most 8 lines) and use words a learner can follow.

Languages: write the poem and the word in the target language and its usual script. Write everything else in the native language.

Format: plain text only, with no headings, bold, lists, or code fences. Put each line of the poem on its own line.`;

export const poetOutputSchema = z.object({
  word: z.string().describe("The word itself, in the target language's usual script."),
  pronunciation: z
    .string()
    .describe("How to say the word, in the native language's script. Empty if the spelling already shows it."),
  meaning: z.string().describe("The everyday meaning in one plain sentence, in the native language."),
  etymological_soul: z
    .string()
    .describe("The cultural and historical origin of the word, in the native language. Two to four sentences."),
  original_poetry: z.string().describe("The short poem in the target language, one line per line."),
  poem_romanized: z
    .string()
    .describe("The poem romanized line by line. Empty if the target language uses the Latin script."),
  soulful_translation: z
    .string()
    .describe("A faithful, expressive translation of the poem into the native language, line by line."),
  philosophical_reflection: z
    .string()
    .describe("How the word connects to shared human experience. Two to three sentences, native language."),
  visual_metaphor: z
    .string()
    .describe("A vivid scene that helps the learner remember the word. Two sentences, native language."),
});
