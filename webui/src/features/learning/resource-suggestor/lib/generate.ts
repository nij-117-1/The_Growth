// src/features/learning/resource-suggestor/lib/generate.ts
/**
 * Server-only model call for the Resource Suggestor. Ports the
 * ResourceSuggestor DSPy signature in
 * Backend/learning/resource_suggestor/services.py.
 */
import { newSeed } from "@/lib/seed";
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import type { ResourceSuggestorRequest, ResourceSuggestorResponse } from "../types";
import { stripUnlistedLinks } from "./sources";

const INSTRUCTIONS = `You are an expert Learning Resource Advisor. Your role is to analyze a learner's current background and their target learning topic, then provide personalized, high-quality resource recommendations.

Consider the learner's existing knowledge so that the resources:
- Bridge the gap between their current level and the target topic.
- Match their preferred learning style and constraints.
- Progress from foundational to advanced as needed.
- Include diverse resource types for comprehensive learning.

Write learning_path_summary first: a brief overview of the recommended learning approach and progression.
Then write recommended_resources: a list of 5 to 8 curated resources. Each has:
- title: the exact name of the resource.
- type: one of book, youtube_video, blog_post, online_course, documentation, podcast, github_repo, or paper.
- author_or_creator: who created it, if known.
- description: what it covers and its key focus.
- difficulty_level: beginner, intermediate, or advanced.
- estimated_time: approximate time to complete (for example "3 hours" or "2 weeks").
- why_recommended: the specific reason it fits the learner's background and goals.
- prerequisite_knowledge: what the learner should know before starting.
- access_info: how to access it (a platform name, or "search for: [title]"). Never write a URL anywhere in your answer, because links cannot be checked here.
Then write next_steps: the order to consume the resources and what to do after completing them.`;

const resourceSchema = z.object({
  title: z.string(),
  type: z.string(),
  author_or_creator: z.string(),
  description: z.string(),
  difficulty_level: z.string(),
  estimated_time: z.string(),
  why_recommended: z.string(),
  prerequisite_knowledge: z.string(),
  access_info: z.string(),
});

const suggestorSchema = z.object({
  learning_path_summary: z.string(),
  recommended_resources: z.array(resourceSchema),
  next_steps: z.string(),
});

/** AI-only mode: one model call, answered from the model's own knowledge. Nothing is searched. */
export async function generateResourceSuggestions(
  input: ResourceSuggestorRequest,
): Promise<ResourceSuggestorResponse> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: INSTRUCTIONS,
    sections: [
      { label: "Variation seed (use it to vary ideas, examples and wording on every run)", value: newSeed("resources") },
      { label: "Background subject", value: input.background_subject },
      { label: "Target topic", value: input.target_topic },
      {
        label: "Additional preferences",
        value: input.additional_preferences || "No specific preferences provided.",
      },
    ],
    schema: suggestorSchema,
    toolName: "return_resource_suggestions",
    toolDescription: "Return the learning path summary, the curated resources, and the next steps.",
    temperature: 0.7,
  });
  if (!result.ok) throw new Error(result.error);
  const clean = (text: string) => stripUnlistedLinks(text);
  return {
    learning_path_summary: clean(result.data.learning_path_summary),
    recommended_resources: result.data.recommended_resources.map((r) => ({
      ...r,
      description: clean(r.description),
      why_recommended: clean(r.why_recommended),
      prerequisite_knowledge: clean(r.prerequisite_knowledge),
      access_info: clean(r.access_info),
    })),
    next_steps: clean(result.data.next_steps),
    status: "success",
    search_mode: "llm",
  };
}
