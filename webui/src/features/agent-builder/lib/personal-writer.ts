// src/features/agent-builder/lib/personal-writer.ts
/**
 * Schema and instructions for "Write with AI": turns a short idea into a personal agent's fields.
 * Server-only: used by personal-actions.ts through runStructured() (src/features/ai/lib/structured.ts).
 */
import "server-only";
import { z } from "zod";
import { PERSONAL_LIMITS } from "./personal-model";

export const PERSONA_WRITER_TEMPERATURE = 0.7;

export const PERSONA_WRITER_INSTRUCTIONS =
  "You design chatbot personas. Given a short idea, write a persona name, a one-sentence description, a single emoji avatar, a complete second-person system prompt (starting with 'You are') that sets the persona's role, personality, tone, and rules, and up to four short starter messages a user could send to begin chatting. Keep the system prompt under 200 words.";

export const PERSONA_WRITER_TOOL = {
  name: "write_persona",
  description: "Save the persona's name, description, avatar, system prompt, and starter messages.",
} as const;

/** Output keys match the persona draft fields. None are numeric, so no order rule is needed. */
export const personaWriterSchema = z.object({
  name: z.string().describe(`A short persona name, under ${PERSONAL_LIMITS.nameChars} characters.`),
  description: z.string().describe("One sentence saying what the persona helps with."),
  avatar: z.string().describe("A single emoji that represents the persona."),
  systemPrompt: z.string().describe("The complete system prompt that drives the persona's replies."),
  starters: z.string().describe("Up to four starter messages, one per line."),
});

export type PersonaWriterOutput = z.infer<typeof personaWriterSchema>;
