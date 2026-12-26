// src/features/learning/topic-of-the-day/lib/persona.ts
/**
 * Writes the teacher persona and system prompt for one broader topic. Server-only.
 * Returns null when the model call fails, so the caller can carry on without a persona.
 */
import "server-only";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import type { BroadPersona } from "../types";
import { broadPersonaInstructions, broadPersonaSchema } from "./schema";

export async function generateBroadPersona(masterSubjectName: string, broadName: string): Promise<BroadPersona | null> {
  try {
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: broadPersonaInstructions,
      sections: [
        { label: "Master subject", value: masterSubjectName },
        { label: "Broader topic", value: broadName },
      ],
      schema: broadPersonaSchema,
      toolName: "design_topic_persona",
      toolDescription: "Return a one-line teacher persona and the system prompt for topics in this broader topic.",
      temperature: 0.5,
    });
    if (!result.ok) return null;
    const persona = result.data.persona.trim();
    const systemPrompt = result.data.systemPrompt.trim();
    return persona && systemPrompt ? { persona, systemPrompt } : null;
  } catch {
    return null;
  }
}
