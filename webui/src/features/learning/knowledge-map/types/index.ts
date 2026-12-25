// src/features/learning/knowledge-map/types/index.ts
/**
 * A knowledge map is a tree that grows from one origin node. Each node keeps the learner's own
 * notes, the text they wrote when they asked for branches. Stored per user.
 */
import { z } from "zod";

/** What a branch is in relation to its parent. */
export const NODE_KINDS = ["topic", "prerequisite", "counterexample", "tradeoff", "application", "question"] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

export const KIND_LABEL: Record<NodeKind, string> = {
  topic: "Subtopic",
  prerequisite: "Prerequisite",
  counterexample: "Counterexample",
  tradeoff: "Trade-off",
  application: "Application",
  question: "Open question",
};

/** Who put a node on the map. Only "learner" nodes, or nodes with notes, count as the learner's knowledge. */
export const NODE_ORIGINS = ["learner", "ai", "import"] as const;
export type NodeOrigin = (typeof NODE_ORIGINS)[number];

export interface KnowledgeNode {
  id: string;
  title: string;
  /** What the learner knows, in their own words. */
  notes: string;
  /** Reference text from an AI suggestion or an import. Never counted as the learner's knowledge. */
  summary: string;
  /** The last AI synthesis of this branch. */
  synthesis: string;
  kind: NodeKind;
  origin: NodeOrigin;
  /** Marked by the learner as a crux: a point the rest depends on. */
  pinned: boolean;
  subtopics: KnowledgeNode[];
}

/** Longest node title, map subject, and notes. Stored maps that exceed these fail to load. */
export const TITLE_MAX = 200;
export const SUBJECT_MAX = 120;
export const NOTES_MAX = 20000;
export const NODE_SUMMARY_MAX = 6000;
export const SYNTHESIS_MAX = 12000;
/** Longest chat question, and longest stored chat message. */
export const QUESTION_MAX = 2000;
export const CHAT_MESSAGE_MAX = 8000;
/** Newest chat messages kept per node. */
export const CHAT_KEEP = 30;

export const KnowledgeNodeSchema: z.ZodType<KnowledgeNode> = z.lazy(() =>
  z.object({
    id: z.string().min(1),
    title: z.string().min(1, "Node title is required").max(TITLE_MAX),
    notes: z.string().max(NOTES_MAX).default(""),
    summary: z.string().max(NODE_SUMMARY_MAX).default(""),
    synthesis: z.string().max(SYNTHESIS_MAX).default(""),
    kind: z.enum(NODE_KINDS).default("topic"),
    origin: z.enum(NODE_ORIGINS).default("learner"),
    pinned: z.boolean().default(false),
    subtopics: z.array(KnowledgeNodeSchema).default([]),
  }),
) as z.ZodType<KnowledgeNode>;

/** Maximum number of nodes in one map. */
export const MAX_MAP_NODES = 200;
/** Maximum number of maps per user. */
export const MAX_MAPS = 100;

/** The study module a map was imported from. */
export const SOURCE_MODULES = ["explainer", "one-percent", "topic-of-the-day"] as const;
export type SourceModule = (typeof SOURCE_MODULES)[number];

export const MapSourceSchema = z.object({
  module: z.enum(SOURCE_MODULES),
  label: z.string().max(TITLE_MAX),
});
export type MapSource = z.infer<typeof MapSourceSchema>;

export const KnowledgeMapSchema = z.object({
  id: z.string().min(1),
  owner: z.string().min(1),
  /** The master subject the map belongs to. Untagged maps belong to the oldest subject. */
  masterSubjectId: z.string().optional(),
  subject: z.string().min(1, "Give the map a subject").max(SUBJECT_MAX),
  root: KnowledgeNodeSchema,
  source: MapSourceSchema.optional(),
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

/** Failures are returned, not thrown: production hides the message of a thrown action error. */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

/**
 * Result of asking for branches. A conflict carries the latest saved map; no branches are kept.
 * With `added` 0 nothing was saved, and `question` may ask the learner for more detail.
 */
export type ExpandKnowledgeNodeResult =
  | { ok: true; added: number; question: string; map: KnowledgeMap }
  | { ok: false; reason: "conflict"; latest: KnowledgeMap }
  | { ok: false; reason: "error"; error: string };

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

/** What the model can be asked to suggest under a node. */
export const SUGGEST_MODES = ["topic", "prerequisite", "counterexample", "tradeoff", "application"] as const;
export type SuggestMode = (typeof SUGGEST_MODES)[number];

export const SuggestInputSchema = z.object({
  mapId: z.string().min(1),
  nodeId: z.string().min(1),
  mode: z.enum(SUGGEST_MODES),
  /** 2 also suggests points under each suggestion. */
  depth: z.union([z.literal(1), z.literal(2)]),
  focus: z.string().trim().max(500).default(""),
});

export interface Suggestion {
  title: string;
  why: string;
  children: string[];
}

export const ChatInputSchema = z.object({
  mapId: z.string().min(1),
  nodeId: z.string().min(1),
  question: z.string().trim().min(1, "Write a question first.").max(QUESTION_MAX),
});

export const ChatMessageSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(CHAT_MESSAGE_MAX),
  createdAt: z.string(),
  /** Branch titles the assistant proposed. Assistant messages only. */
  branches: z.array(z.string().max(TITLE_MAX)).default([]),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

/** What to import. Ids are checked against the signed-in user's own data. */
export const ImportRefSchema = z.discriminatedUnion("module", [
  z.object({ module: z.literal("topic-of-the-day"), id: z.string().min(1).max(100) }),
  z.object({ module: z.literal("one-percent"), id: z.string().min(1).max(100) }),
  z.object({
    module: z.literal("explainer"),
    topic: z.string().trim().min(1).max(TITLE_MAX * 2),
    takeaway: z.string().max(20000).default(""),
    body: z.string().max(40000),
  }),
  z.object({ module: z.literal("explainer-saved"), id: z.string().min(1).max(200) }),
]);
export type ImportRef = z.input<typeof ImportRefSchema>;

export interface ImportOption {
  ref: ImportRef;
  title: string;
  detail: string;
}

export interface ImportOptions {
  topics: ImportOption[];
  onePercent: ImportOption[];
  explainer: ImportOption[];
}
