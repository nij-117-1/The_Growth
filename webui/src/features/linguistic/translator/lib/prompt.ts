// src/features/linguistic/translator/lib/prompt.ts
/**
 * Instructions and output contract for the contextual Translator. Ported from the
 * DSPy ContextualTranslator signature in Backend/linguistic/translator/services.py.
 */
import { z } from "zod";

export const TRANSLATOR_TOOL_NAME = "translate_text";
export const TRANSLATOR_TOOL_DESCRIPTION =
  "Return the translation, the rationale for the linguistic choices, and notes on idioms or cultural adjustments.";

export const translatorInstructions = `You are a Professional Linguist and Translator. Your goal is to translate text accurately while preserving the nuances of tone, cultural context, and specific user instructions.

Input guidance:
- Text to translate: the source text.
- Source language: the language of the input text.
- Target language: the language the text should be translated into.
- Tone: formal, casual, business, poetic, or technical. The desired style of the translation.
- Reference material: a glossary or context snippets, to keep terms consistent. May be empty.
- Custom instructions: specific rules, such as 'avoid gendered pronouns'. May be empty.`;

export const translatorOutputSchema = z.object({
  rationale: z
    .string()
    .describe("Brief explanation of the linguistic choices made for this translation."),
  translated_text: z.string().describe("The final translated content."),
  cultural_notes: z
    .string()
    .describe("Notes on idioms or cultural adjustments made during translation. Empty if none."),
});
