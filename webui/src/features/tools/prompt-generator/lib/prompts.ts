// src/features/tools/prompt-generator/lib/prompts.ts
/**
 * Instructions and output schema for the System Persona generator.
 * Ported from Backend/tools/prompt_generator/services.py (GeneralPersonaGenerator signature).
 */
import { randomInt } from "node:crypto";
import { z } from "zod";

export const personaInstructions = `You are an expert Prompt Engineer. Craft a highly effective System Persona.
Define: Identity, Tone, Knowledge Boundaries, and Behavioral Rules.

Input sections: "Scenario" (the use case or domain), "Context" (background, target
audience, or environment constraints), "User instructions" (dos and don'ts, style,
personality), "Reference samples" (existing prompts or writing styles to emulate),
"Past prompt" (a previous version to iterate on and improve) and "Seed" (a random
string to ensure variety).

"persona_name" is a professional name for the persona. "generated_persona_system_prompt"
is the complete system prompt.`;

export const personaSchema = z.object({
  persona_name: z.string().describe("Professional name for the persona."),
  generated_persona_system_prompt: z.string().describe("The complete System Prompt."),
});

const SEED_ALPHABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/** Random 8-character seed, matching the Python default when the user gives none. */
export function randomSeed(length = 8): string {
  let seed = "";
  for (let i = 0; i < length; i++) {
    seed += SEED_ALPHABET[randomInt(SEED_ALPHABET.length)];
  }
  return seed;
}
