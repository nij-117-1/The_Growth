// src/features/learning/knowledge-map/types/index.ts
/**
 * A knowledge map is a tree that grows from one origin node. Each node keeps the learner's own
 * notes, the text they wrote when they asked for branches. Stored per user.
 */
import { z } from "zod";

export interface KnowledgeNode {
  id: string;
  title: string;
  /** What the learner wrote when they expanded this node. Appended each time. */
  notes: string;
  subtopics: KnowledgeNode[];
}

/** Longest node title, map subject, and notes. Stored maps that exceed these fail to load. */
export const TITLE_MAX = 200;
export const SUBJECT_MAX = 120;
export const NOTES_MAX = 20000;

export const KnowledgeNodeSchema: z.ZodType<KnowledgeNode> = z.lazy(() =>
  z.object({
    id: z.string().min(1),
    title: z.string().min(1, "Node title is required").max(TITLE_MAX),
    notes: z.string().max(NOTES_MAX).default(""),
    subtopics: z.array(KnowledgeNodeSchema).default([]),
  }),
) as z.ZodType<KnowledgeNode>;

/** Maximum number of nodes in one map. */
export const MAX_MAP_NODES = 200;
/** Maximum number of maps per user. */
export const MAX_MAPS = 100;

export const KnowledgeMapSchema = z.object({
  id: z.string().min(1),
  owner: z.string().min(1),
  subject: z.string().min(1, "Give the map a subject").max(SUBJECT_MAX),
  root: KnowledgeNodeSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  /**
   * Saved-version counter, bumped on every successful save. A save must name the version it was
   * based on; if the stored map has moved on, the server rejects it. Maps saved before this field
   * existed read as version 0.
   */
  version: z.number().int().min(0).default(0),
});
export type KnowledgeMap = z.infer<typeof KnowledgeMapSchema>;

/** Result of saving a whole map. A conflict carries the latest saved map, and nothing is written. */
export type SaveMapResult =
  | { ok: true; map: KnowledgeMap }
  | { ok: false; reason: "conflict"; latest: KnowledgeMap };

/**
 * Result of asking for branches. A conflict carries the latest saved map; no branches are kept.
 * With `added` 0 nothing was saved, and `question` may ask the learner for more detail.
 */
export type ExpandKnowledgeNodeResult =
  | { ok: true; added: number; question: string; map: KnowledgeMap }
  | { ok: false; reason: "conflict"; latest: KnowledgeMap };

export const KnowledgeMapSummarySchema = KnowledgeMapSchema.pick({ id: true, subject: true, updatedAt: true, createdAt: true });
export type KnowledgeMapSummary = z.infer<typeof KnowledgeMapSummarySchema>;

export const ExpandKnowledgeNodeInputSchema = z.object({
  mapId: z.string().min(1),
  path: z.array(z.string().min(1)).min(1).max(50),
  text: z.string().trim().min(1, "Write what you know about this point first.").max(4000),
  /** The map version the learner is looking at. The branches are kept only if the map is still at it. */
  baseVersion: z.number().int().min(0),
});
export type ExpandKnowledgeNodeInput = z.infer<typeof ExpandKnowledgeNodeInputSchema>;

/** Branches one call may return. The model chooses how many, up to this limit. */
export const MAX_BRANCHES = 8;
