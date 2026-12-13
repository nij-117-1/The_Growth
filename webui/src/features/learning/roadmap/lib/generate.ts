// src/features/learning/roadmap/lib/generate.ts
/**
 * Server-only model calls for the Roadmap Generator. Ports the three DSPy
 * signatures in Backend/learning/roadmap/services.py:
 *   - PersonaGenerator      -> generatePersona
 *   - MainTopicGenerator    -> generateMainTopics
 *   - SubtopicGenerator     -> generateSubtopics
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type StructuredResult } from "@/features/ai/lib/structured";
import type { ExpandTopicRequest, ExpandTopicResponse, RoadmapRequest, RoadmapResponse } from "../types";

function unwrap<T>(result: StructuredResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

const PERSONA_INSTRUCTIONS = `Analyze the user's learning goal and write a specific expert persona. This persona will act as the system prompt for the roadmap generation.

Write generated_persona_prompt: a detailed system prompt describing the expert persona, their tone, and their pedagogical approach.`;

const personaSchema = z.object({ generated_persona_prompt: z.string() });

async function generatePersona(input: RoadmapRequest): Promise<string> {
  const { client, modelName } = await getLlmForCurrentUser();
  const data = unwrap(
    await runStructured({
      client,
      modelName,
      instructions: PERSONA_INSTRUCTIONS,
      sections: [
        { label: "Learning topic", value: input.subject },
        { label: "Target level", value: input.target_level },
        { label: "Persona style requirements", value: input.persona_style },
      ],
      schema: personaSchema,
      toolName: "return_expert_persona",
      toolDescription: "Return the expert persona system prompt.",
      temperature: 0.5,
    }),
  );
  return data.generated_persona_prompt;
}

const MAIN_TOPICS_INSTRUCTIONS = `Generate the high-level chapters of a learning roadmap, written in the voice of the given persona.

Write main_topics: a list of the main headings, in learning order, from the starting level to the target level.`;

const mainTopicsSchema = z.object({ main_topics: z.array(z.string()) });

async function generateMainTopics(input: RoadmapRequest, persona: string): Promise<string[]> {
  const { client, modelName } = await getLlmForCurrentUser();
  const data = unwrap(
    await runStructured({
      client,
      modelName,
      instructions: `${MAIN_TOPICS_INSTRUCTIONS}\n\nPersona to adopt:\n${persona}`,
      sections: [
        { label: "Learning topic", value: input.subject },
        { label: "Current level", value: input.start_level },
        { label: "Target level", value: input.target_level },
        { label: "Roadmap type", value: input.mode },
        { label: "User instructions", value: input.user_instructions },
      ],
      schema: mainTopicsSchema,
      toolName: "return_main_topics",
      toolDescription: "Return the main headings of the roadmap.",
      temperature: 0.5,
    }),
  );
  return data.main_topics;
}

/** Step 1 persona, then step 2 main topics. Same two steps as the Python service. */
export async function generateRoadmapData(input: RoadmapRequest): Promise<RoadmapResponse> {
  const persona = await generatePersona(input);
  const mainTopics = await generateMainTopics(input, persona);
  return { generated_persona_prompt: persona, main_topics: mainTopics, status: "success" };
}

const SUBTOPIC_INSTRUCTIONS = `Generate specific deep-dive points for one segment of a learning roadmap. Use the overall goal and the full topic sequence to keep the points relevant.

Write subtopics: a list of specific concepts, tasks, or lessons for the current module. For a "short" roadmap give a few brief items; for a "detailed" roadmap give a fuller list.
Write milestone: a specific project or test that confirms mastery of this module.`;

const subtopicSchema = z.object({
  subtopics: z.array(z.string()),
  milestone: z.string(),
});

export async function generateSubtopics(input: ExpandTopicRequest): Promise<ExpandTopicResponse> {
  const { client, modelName } = await getLlmForCurrentUser();
  const data = unwrap(
    await runStructured({
      client,
      modelName,
      instructions: `${SUBTOPIC_INSTRUCTIONS}\n\nPersona to adopt:\n${input.persona}`,
      sections: [
        { label: "Learning topic", value: input.subject },
        { label: "Target level", value: input.target_level },
        { label: "Full topic sequence", value: input.full_topic_list.map((t, i) => `${i + 1}. ${t}`).join("\n") },
        { label: "Module to expand", value: input.current_module },
        { label: "Roadmap type", value: input.mode },
      ],
      schema: subtopicSchema,
      toolName: "return_module_subtopics",
      toolDescription: "Return the subtopics and the milestone for the module.",
      temperature: 0.5,
    }),
  );
  return { topic: input.current_module, subtopics: data.subtopics, milestone: data.milestone, status: "success" };
}
