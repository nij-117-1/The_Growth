// src/features/learning/roadmap/types/index.ts
/**
 * Zod schemas + types for the Roadmap Generator service and the persisted
 * roadmap documents stored in DATA_DIR/roadmaps.json.
 */
import { z } from "zod";

// ---------------------------------------------------------------------------
// Backend API contracts (learning/roadmap/api.md)
// ---------------------------------------------------------------------------

export const RoadmapRequestSchema = z.object({
  subject: z.string().trim().min(1, "Subject is required").max(200, "Keep the subject under 200 characters"),
  start_level: z.string().min(1, "Start level is required"),
  target_level: z.string().min(1, "Target level is required"),
  mode: z.enum(["detailed", "short"]).default("detailed"),
  persona_style: z.string().min(1, "Persona style is required").default("industry expert"),
  user_instructions: z.string().max(2000, "Keep instructions under 2000 characters").default(""),
});
export type RoadmapRequest = z.infer<typeof RoadmapRequestSchema>;

export const RoadmapResponseSchema = z.object({
  generated_persona_prompt: z.string(),
  main_topics: z.array(z.string()),
  status: z.string().optional(),
});
export type RoadmapResponse = z.infer<typeof RoadmapResponseSchema>;

export const ExpandTopicRequestSchema = z.object({
  persona: z.string().min(1),
  start_level: z.string().default(""),
  user_instructions: z.string().default(""),
  subject: z.string().min(1),
  target_level: z.string().min(1),
  full_topic_list: z.array(z.string()),
  current_module: z.string().min(1),
  mode: z.enum(["detailed", "short"]).default("detailed"),
});
export type ExpandTopicRequest = z.infer<typeof ExpandTopicRequestSchema>;

export const ExpandTopicResponseSchema = z.object({
  topic: z.string(),
  subtopics: z.array(z.string()),
  milestone: z.string(),
  status: z.string().optional(),
});
export type ExpandTopicResponse = z.infer<typeof ExpandTopicResponseSchema>;

/** Result of an action whose failure message the user must see. Thrown messages are hidden in production. */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

// ---------------------------------------------------------------------------
// Persisted roadmap documents
// ---------------------------------------------------------------------------

/**
 * A subpoint at any depth. Its own `subtopics` are the next level down. Records saved
 * before the mind map existed have no `subtopics` on subpoints, so it defaults to [].
 */
export interface RoadmapSubtopic {
  id: string;
  title: string;
  done: boolean;
  subtopics: RoadmapSubtopic[];
}

export const RoadmapSubtopicSchema: z.ZodType<RoadmapSubtopic> = z.lazy(() =>
  z.object({
    id: z.string(),
    title: z.string().min(1, "Subtopic title is required"),
    done: z.boolean(),
    subtopics: z.array(RoadmapSubtopicSchema).default([]),
  }),
) as z.ZodType<RoadmapSubtopic>;

/** Maximum number of points (all depths, all main points) in one roadmap. */
export const MAX_ROADMAP_NODES = 200;

export const RoadmapMainPointSchema = z.object({
  id: z.string(),
  title: z.string().min(1, "Main point title is required"),
  done: z.boolean(),
  milestone: z.string().optional(),
  subtopics: z.array(RoadmapSubtopicSchema).default([]),
});
export type RoadmapMainPoint = z.infer<typeof RoadmapMainPointSchema>;

export const RoadmapSchema = z.object({
  id: z.string(),
  owner: z.string(),
  /** The master subject this roadmap was created under. Missing on records saved before master subjects. */
  masterSubjectId: z.string().optional(),
  subject: z.string().min(1, "Subject is required"),
  start_level: z.string().min(1),
  target_level: z.string().min(1),
  mode: z.string(),
  persona_style: z.string(),
  user_instructions: z.string(),
  persona: z.string(),
  main_topics: z.array(RoadmapMainPointSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Roadmap = z.infer<typeof RoadmapSchema>;

/** Payload for creating a roadmap (owner/id/timestamps are added server-side). */
export const CreateRoadmapInputSchema = z.object({
  subject: z.string().trim().min(1, "Subject is required"),
  start_level: z.string().min(1),
  target_level: z.string().min(1),
  mode: z.string(),
  persona_style: z.string(),
  user_instructions: z.string(),
  persona: z.string(),
  main_topics: z.array(z.string().trim().min(1)).max(MAX_ROADMAP_NODES),
});
export type CreateRoadmapInput = z.infer<typeof CreateRoadmapInputSchema>;

/** Most children one expansion step adds. */
export const MAX_EXPAND_COUNT = 8;

/**
 * One AI expansion step: add children under the node at `path` (main point id first, then subpoint ids).
 * `count` is the number the user asked for. `null` means "best fit": the model picks how many fit the point.
 */
export const ExpandNodeInputSchema = z.object({
  path: z.array(z.string().min(1)).min(1).max(50),
  count: z.number().int().min(1).max(MAX_EXPAND_COUNT).nullable(),
  focus: z.string().max(300).default(""),
});
export type ExpandNodeInput = z.infer<typeof ExpandNodeInputSchema>;

/** Path to one point or subpoint: the main point id first, then subpoint ids down to the node. */
export const NodePathInputSchema = z.array(z.string().min(1)).min(1).max(50);

/** Parent of a new point: [] for a main point, otherwise the path to the point it goes under. */
export const NodeParentPathInputSchema = z.array(z.string().min(1)).max(50);

/** New title for a point or subpoint. Same rule as the stored title. */
export const NodeTitleInputSchema = z.string().min(1, "Title is required");

/** A new point or subpoint. The id is made by the client so the optimistic copy and the saved copy match. */
export const NewNodeInputSchema = z.object({
  id: z.string().min(1).max(100),
  title: NodeTitleInputSchema,
});
export type NewNodeInput = z.infer<typeof NewNodeInputSchema>;
