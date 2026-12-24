// src/features/linguistic/roleplay/lib/role-generate.ts
/**
 * Server-only AI generator for a roleplay persona (name plus system prompt). One forced tool call
 * through runStructured, validated with zod. The result is a draft: the user reviews it in the
 * form and saves it there.
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import type { RoleGenerateResponse } from "../types";

const TEMPERATURE = 1.0;

export const ROLE_GENERATE_INSTRUCTIONS = `You design a character persona for a roleplay chatbot. The persona is the system prompt the chatbot follows in every turn.
- name: a short snake_case identifier for the persona, lower case, letters, digits and underscores only, for example "grumpy_waiter". It must not match any name in "Existing persona names".
- prompt: the persona system prompt, 2 to 6 sentences, in second person ("You are..."). Give the character a role, a personality, a way of speaking, and what they want from the person they talk to. Keep it playable in a conversation: the character can ask questions, react, and move the scene forward.
- If the user gave an idea, build the persona around it. If not, invent an original, varied character (different jobs, moods, and settings).`;

export const ROLE_GENERATE_TOOL_NAME = "write_roleplay_persona";
export const ROLE_GENERATE_TOOL_DESCRIPTION =
  "Return a snake_case persona name and the persona system prompt.";

const roleDraftSchema = z.object({
  name: z.string().min(1).max(60).regex(/^[a-z][a-z0-9_]*$/, "Use lower case letters, digits and underscores"),
  prompt: z.string().min(1).max(5000),
});

export async function generateRoleplayRole(input: {
  idea: string;
  existingNames: readonly string[];
}): Promise<RoleGenerateResponse> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const result = await runStructured({
    client,
    modelName,
    instructions: ROLE_GENERATE_INSTRUCTIONS,
    sections: [
      { label: "User idea", value: input.idea || "None. Invent an original character." },
      {
        label: "Existing persona names",
        value: input.existingNames.length > 0 ? input.existingNames.join(", ") : "None yet.",
      },
    ],
    schema: roleDraftSchema,
    toolName: ROLE_GENERATE_TOOL_NAME,
    toolDescription: ROLE_GENERATE_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
