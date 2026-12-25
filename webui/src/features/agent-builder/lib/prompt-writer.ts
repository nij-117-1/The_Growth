// src/features/agent-builder/lib/prompt-writer.ts
/**
 * Schema and instructions for "Write with AI" and "Edit with AI" on an agent's system prompt
 * (instructions). Server-only: called from actions/prompt-writer-actions.ts through runStructured().
 */
import "server-only";
import { z } from "zod";
import { PERSONAL_LIMITS } from "./personal-model";

export const PROMPT_WRITER_TEMPERATURE = 0.6;

/** Longest system prompt the writer may return. Matches the persona limit; shared agents accept more but the writer stays short. */
export const PROMPT_WRITER_MAX_CHARS = PERSONAL_LIMITS.systemPromptChars;

export type PromptWriterMode = "write" | "edit";

const BASE_RULES =
  "The output is a complete system prompt written in second person, starting with 'You are'. It sets the role, goal, tone, and rules. Keep it under 300 words. Use short paragraphs or a few bullet points. Do not add greetings, markdown code fences, or commentary outside the prompt.";

export const PROMPT_WRITER_INSTRUCTIONS: Record<PromptWriterMode, string> = {
  write: `You write system prompts for AI assistants. Given the assistant's name, its short description, and what the user wants it to do, write a full system prompt. ${BASE_RULES}`,
  edit: `You revise an existing system prompt for an AI assistant. Apply the user's change request to the current prompt. Keep everything the request does not ask to change, keep the same language, and keep the assistant's purpose. ${BASE_RULES}`,
};

export const PROMPT_WRITER_TOOL = {
  name: "write_system_prompt",
  description: "Save the complete system prompt and a one-sentence note on what was written or changed.",
} as const;

export const promptWriterSchema = z.object({
  prompt: z.string().describe(`The complete system prompt, under ${PROMPT_WRITER_MAX_CHARS} characters.`),
  note: z.string().describe("One short sentence saying what was written or what changed. Plain text."),
});

export type PromptWriterOutput = z.infer<typeof promptWriterSchema>;

/** Normalises model output: trims, drops code fences the model may add, and enforces the length cap. */
export function normalizePrompt(raw: PromptWriterOutput): { prompt: string; note: string } | null {
  const prompt = raw.prompt
    .trim()
    .replace(/^```[a-z]*\n?/i, "")
    .replace(/\n?```$/, "")
    .trim()
    .slice(0, PROMPT_WRITER_MAX_CHARS);
  if (!prompt) return null;
  return { prompt, note: raw.note.trim().slice(0, 240) };
}
