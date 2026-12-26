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
import { runStructured } from "@/features/learning/lib/structured";
import { type StructuredResult } from "@/features/ai/lib/structured";
import type { ExpandTopicRequest, ExpandTopicResponse, RoadmapRequest, RoadmapResponse } from "../types";

function unwrap<T>(result: StructuredResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

/** Trims, drops list markers and empty or repeated titles. */
function cleanTitles(titles: string[]): string[] {
  const seen = new Set<string>();
  return titles
    .map((title) => title.replace(/^\s*(?:[-*#]+|\d+[.)])\s+/, "").replace(/\*\*/g, "").trim())
    .filter((title) => {
      const key = title.toLowerCase();
      if (!title || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

const PERSONA_INSTRUCTIONS = `Analyze the user's learning goal and write a specific expert persona. This persona will act as the system prompt for the roadmap generation.

Write generated_persona_prompt: a detailed system prompt describing the expert persona, their tone, and their pedagogical approach.`;

const personaSchema = z.object({ generated_persona_prompt: z.string() });

async function generatePersona(input: RoadmapRequest): Promise<string> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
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

Write main_topics: the main headings in learning order, from the starting level to the target level. Do not include anything the learner already knows at the starting level, and do not repeat a heading.
- Give 4 to 6 headings for a "short" roadmap and 7 to 12 for a "detailed" one.
- Each heading is a plain title of 2 to 8 words: no numbering, no Markdown.
- Follow the user instructions when there are any.`;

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
  const topics = cleanTitles(data.main_topics);
  if (topics.length === 0) throw new Error("The model returned no main points. Try again.");
  return topics;
}

/** Step 1 persona, then step 2 main topics. Same two steps as the Python service. */
export async function generateRoadmapData(input: RoadmapRequest): Promise<RoadmapResponse> {
  const persona = await generatePersona(input);
  const mainTopics = await generateMainTopics(input, persona);
  return { generated_persona_prompt: persona, main_topics: mainTopics, status: "success" };
}

const SUBTOPIC_INSTRUCTIONS = `Generate specific deep-dive points for one segment of a learning roadmap. Use the overall goal and the full topic sequence to keep the points relevant.

Write subtopics: specific concepts, tasks, or lessons for the current module, in learning order. Give 3 to 5 for a "short" roadmap and 6 to 10 for a "detailed" one. Each is a plain title of 2 to 12 words: no numbering, no Markdown. Do not repeat what other modules in the sequence cover. Follow the user instructions when there are any.
Write milestone: one sentence naming a specific project or test that shows the learner has mastered this module.`;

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
        { label: "Starting level", value: input.start_level },
        { label: "Target level", value: input.target_level },
        { label: "User instructions", value: input.user_instructions },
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
  const subtopics = cleanTitles(data.subtopics);
  // An empty list would replace the current subpoints with nothing.
  if (subtopics.length === 0) throw new Error("The model returned no subpoints. Nothing was changed.");
  return { topic: input.current_module, subtopics, milestone: data.milestone.trim(), status: "success" };
}

export interface ChildPointsInput {
  persona: string;
  subject: string;
  target_level: string;
  mode: string;
  /** Titles from the top of the roadmap down to the point being expanded. */
  path_titles: string[];
  /** Titles of the point's existing children and its siblings, so new points do not repeat them. */
  existing_titles: string[];
  /** Number of points to write. Null means "best fit": the model chooses, up to `maxCount`. */
  count: number | null;
  /** Most points to return. Used when `count` is null. */
  maxCount: number;
  focus: string;
  user_instructions: string;
}

const CHILD_POINTS_INSTRUCTIONS = `Break one point of a learning roadmap into its next level of sub-points. Each sub-point must be a distinct part of the point's path, not a repeat of the point's ancestors, siblings, or existing children.

Write points: in learning order. Each point is a short title of 2 to 10 words.
- If a number is given, write exactly that many points.
- If the number is "best fit", choose how many points this one point really needs, from 2 up to the stated maximum. Do not pad the list to reach the maximum.
- If there are existing points, cover parts of the point they do not cover yet. Write new angles, not rewordings of them.
- If a focus is given, the points must follow it.`;

const childPointsSchema = z.object({ points: z.array(z.string().min(1)) });

/** One level of children under a point at any depth. Returns exactly `count` titles when the model complies. */
export async function generateChildPoints(input: ChildPointsInput): Promise<string[]> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const data = unwrap(
    await runStructured({
      client,
      modelName,
      instructions: `${CHILD_POINTS_INSTRUCTIONS}\n\nPersona to adopt:\n${input.persona}`,
      sections: [
        { label: "Learning topic", value: input.subject },
        { label: "Target level", value: input.target_level },
        { label: "Roadmap type", value: input.mode },
        { label: "Path to the point", value: input.path_titles.join(" > ") },
        { label: "Existing points at this level", value: input.existing_titles.join("\n") || "(none)" },
        {
          label: "Number of sub-points",
          value: input.count === null ? `best fit, from 2 to ${input.maxCount}` : String(input.count),
        },
        { label: "Focus", value: input.focus || "(none)" },
        { label: "User instructions", value: input.user_instructions },
      ],
      schema: childPointsSchema,
      toolName: "return_child_points",
      toolDescription: "Return the next level of sub-points for the point.",
      temperature: 0.5,
      maxTokens: 1500,
    }),
  );
  return data.points.slice(0, input.count ?? input.maxCount);
}
