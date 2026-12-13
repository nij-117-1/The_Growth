// src/features/agent-builder/lib/prompt-studio.ts
/** Prompt library (data/prompts.json). Server only. */

import { createStudio, MAX_TEXT_LENGTH } from "./studio";
import { PROMPT_FIELDS, type StudioBody } from "./studio-config";

function validatePrompt(body: StudioBody): string | null {
  if (body.name.length < 2 || body.name.length > 80) return "Name: 2 to 80 characters.";
  if (body.description.length > 500) return "Description: at most 500 characters.";
  if (!body.content) return "Write the prompt text.";
  if (body.content.length > MAX_TEXT_LENGTH) return `Prompt text: at most ${MAX_TEXT_LENGTH} characters.`;
  return null;
}

export const prompts = createStudio("prompts.json", "prompt", PROMPT_FIELDS, validatePrompt);
