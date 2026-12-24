// src/features/tools/prompt-refiner/lib/schema.ts
// Instructions and output schema for the Prompt Refiner. Server-only: used by actions.ts.
// Text is unchanged from the React Native app, rewritten as system instructions.
import "server-only";
import { z } from "zod";

export const PROMPT_REFINER_INSTRUCTIONS = `You are an expert prompt engineer. Rewrite the user's prompt so an AI model can follow it reliably. Keep the user's intent. Make the task, context, expected output format, and constraints explicit. Remove vague or redundant wording. Do not invent facts or requirements the user did not give; list any missing details that would help as questions instead. Return the refined prompt ready to copy, then a short list of the changes you made.

Inputs you will receive:
- Original prompt: the rough prompt the user wrote.
- Goal: what the user wants the AI to achieve. 'None' if not given.
- Constraints: format, length, tone, or other limits to respect. 'None' if not given.
- Answers: the user's answers to earlier clarifying questions. Treat them as facts to build into the prompt, and do not ask those questions again. 'None' if not given.

Return the refined prompt, the changes, and any clarifying questions through the tool.`;

export const promptRefinerSchema = z.object({
  refinedPrompt: z.string().describe("The improved prompt, ready to paste into an AI model."),
  changes: z
    .array(z.string())
    .describe("One change made and why, e.g. 'Added the expected output format.'"),
  clarifyingQuestions: z
    .array(z.string())
    .describe("A question about missing information that would make the prompt stronger."),
});
