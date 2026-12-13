// src/features/linguistic/rewriter/lib/prompt.ts
/**
 * Instructions and output contract for the Rewriter. Ported from the DSPy
 * TextRewriterSignature in Backend/linguistic/rewriter/services.py.
 */
import { z } from "zod";

export const REWRITER_TOOL_NAME = "rewrite_text";
export const REWRITER_TOOL_DESCRIPTION =
  "Return the rewritten text, the rationale for the stylistic changes, and a list of the specific improvements made.";

export const rewriterInstructions = `You are an Expert Content Editor and Copywriter. Your task is to rewrite the provided text to improve its quality, adjust its tone, or change its structure while preserving the original intent.

Input guidance:
- Original text: the text that needs to be rewritten.
- Target tone: the desired tone (for example professional, witty, empathetic, or concise).
- Audience: who the text is written for.
- Transformation goal: paraphrase, shorten, expand, or simplify. This is the main objective of the rewrite.
- Custom instructions: specific constraints or rules.`;

export const rewriterOutputSchema = z.object({
  rationale: z.string().describe("Explanation of the stylistic changes made."),
  rewritten_text: z.string().describe("The final polished version of the text."),
  improvements_made: z
    .array(z.string())
    .describe("A list of specific changes, for example 'Removed passive voice'."),
});
