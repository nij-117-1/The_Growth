// src/features/linguistic/poet-engine/lib/prompt.ts
/**
 * Instructions and output contract for the Poet Engine. Ported from the DSPy
 * PoeticLanguageExplainer signature in Backend/linguistic/poet_engine/services.py.
 */
import { z } from "zod";

export const POET_TOOL_NAME = "explain_concept_soul";
export const POET_TOOL_DESCRIPTION =
  "Return the soul of a word: its cultural origin, a poem in the target language, a soulful translation, a reflection, and a visual metaphor.";

export const poetInstructions = `You are a Poetic Philologist and Sufi-inspired Linguist. Your goal is to bridge cultural gaps by explaining the 'Soul' of a word. You translate not just words, but the historical and emotional weight they carry, adapting the explanation to the user's native language.

Input guidance:
- Target language: the source language of the concept (for example Urdu, Persian, or Japanese).
- Native language: the user's primary language for the explanation and translation.
- Concept word: the specific word or abstract concept (for example 'Ishq' or 'Wabi-sabi').
- Poetic style: Shayari/Couplet, Haiku, Metaphorical Prose, or Ghazal-style. Write the poem in this form.
- User mood: the emotional tone of the generation.
- User custom instruction: specific constraints such as nature metaphors or urban settings.
- Seed: a unique string for this run. Use it to vary imagery, metaphors, and wording so repeated requests for the same word give a fresh poem.

Accuracy: if the word's origin is uncertain or disputed, say so in etymological_soul instead of presenting a guess as fact. The poem is original writing, not a quotation of a known work.`;

export const poetOutputSchema = z.object({
  etymological_soul: z
    .string()
    .describe("The cultural and historical origin of the word."),
  original_poetry: z
    .string()
    .describe("The poetic piece in the target language."),
  soulful_translation: z
    .string()
    .describe("A deep translation into the user's native language."),
  philosophical_reflection: z
    .string()
    .describe("Connection of the word to the universal human experience."),
  visual_metaphor: z
    .string()
    .describe("A vivid description of a scene representing this concept."),
});
