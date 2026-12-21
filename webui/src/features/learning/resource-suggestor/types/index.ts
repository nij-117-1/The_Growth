// src/features/learning/resource-suggestor/types/index.ts
/**
 * Zod schemas + TypeScript types for the Resource Suggestor API
 * (Backend/learning/resource_suggestor/api.md).
 */
import { z } from "zod";

export const ResourceTypeSchema = z.string();
export const ResourceDifficultySchema = z.string();

/** "web": search the web first and pick only from real results. "llm": answer from the model alone. */
export const SEARCH_MODES = [
  { value: "web", label: "Web search", hint: "Searches the web and only lists links it found. Sends search terms to DuckDuckGo." },
  { value: "llm", label: "AI only", hint: "The AI answers from its own knowledge. Nothing is searched, and links are not checked." },
] as const;
export const SearchModeSchema = z.enum(["web", "llm"]);
export type SearchMode = z.infer<typeof SearchModeSchema>;

export const ResourceSuggestorFormSchema = z.object({
  background_subject: z.string().trim().min(1, "Background subject is required").max(500),
  target_topic: z.string().trim().min(1, "Target topic is required").max(500),
  preferred_format: z.string().trim().max(100).default("any"),
  additional_preferences: z.string().trim().max(1000).default(""),
  search_mode: SearchModeSchema.default("web"),
});
export type ResourceSuggestorFormValues = z.infer<typeof ResourceSuggestorFormSchema>;

export const ResourceSuggestorRequestSchema = z.object({
  background_subject: z.string().trim().min(1),
  target_topic: z.string().trim().min(1),
  additional_preferences: z.string().optional(),
});
export type ResourceSuggestorRequest = z.infer<typeof ResourceSuggestorRequestSchema>;

export const ResourceItemSchema = z.object({
  title: z.string(),
  type: ResourceTypeSchema,
  author_or_creator: z.string(),
  description: z.string(),
  difficulty_level: ResourceDifficultySchema,
  estimated_time: z.string(),
  why_recommended: z.string(),
  prerequisite_knowledge: z.string(),
  access_info: z.string(),
  /** Learner progress on this resource. Optional so results saved before this field still load. */
  saved: z.boolean().optional(),
  done: z.boolean().optional(),
  /** Set only in web mode: a URL copied from the search results. */
  url: z.string().optional(),
  /** True when `url` matched a search result. */
  verified: z.boolean().optional(),
});
export type ResourceItem = z.infer<typeof ResourceItemSchema>;

export const SearchSourceSchema = z.object({
  title: z.string(),
  url: z.string(),
  host: z.string(),
});
export type SearchSource = z.infer<typeof SearchSourceSchema>;

/** Refine controls shown after a result. Each one re-runs generation with one extra constraint. */
export const RefinementIdSchema = z.enum(["more_videos", "more_free", "shorter_path"]);
export type RefinementId = z.infer<typeof RefinementIdSchema>;

export const ResourceSuggestorResponseSchema = z.object({
  learning_path_summary: z.string(),
  recommended_resources: z.array(ResourceItemSchema).default([]),
  next_steps: z.string(),
  status: z.string(),
  /** Id of the run, used to link a result to its history entry. Optional for older results. */
  run_id: z.string().optional(),
  /** Mode that produced the result. Missing on older results. */
  search_mode: SearchModeSchema.optional(),
  /** Web results searched, shown so the user can see what the links came from. */
  sources: z.array(SearchSourceSchema).optional(),
  /** Set when web search was asked for but could not be used, so the output fell back to AI only. */
  search_note: z.string().optional(),
});

/** Input to the Server Action: the form values plus an optional refine constraint. */
export type ResourceSuggestorRunInput = ResourceSuggestorFormValues & { refinement?: RefinementId };
export type ResourceSuggestorResponse = z.infer<typeof ResourceSuggestorResponseSchema>;
