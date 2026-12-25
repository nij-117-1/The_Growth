// src/features/learning/skill-architect/types/index.ts
/**
 * Zod schemas + TypeScript types for the Skill Architect API
 * (Backend/learning/skill_architect/api.md).
 */
import { z } from "zod";

export const SkillArchitectFormSchema = z.object({
  domain_or_skill: z
    .string()
    .trim()
    .min(3, "Enter a topic of at least 3 characters")
    .max(200),
  current_proficiency: z
    .string()
    .trim()
    .min(3, "Say where you are now (at least 3 characters)")
    .max(500),
  target_mastery_level: z
    .string()
    .trim()
    .min(3, "Say where you want to be (at least 3 characters)")
    .max(200),
  learning_constraints: z.string().trim().max(1000).default(""),
});
export type SkillArchitectFormValues = z.infer<typeof SkillArchitectFormSchema>;

export const SkillArchitectRequestSchema = z.object({
  domain_or_skill: z.string().trim().min(3),
  current_proficiency: z.string().trim().min(3),
  target_mastery_level: z.string().trim().min(3),
  learning_constraints: z.string().trim().optional(),
});
export type SkillArchitectRequest = z.infer<typeof SkillArchitectRequestSchema>;

export const SkillTreeLevelSchema = z.object({
  level_name: z.string(),
  root_skills: z.array(z.string()).default([]),
  how_it_works: z.string(),
  proof_of_mastery: z.string(),
  unlock_condition: z.string(),
});
export type SkillTreeLevel = z.infer<typeof SkillTreeLevelSchema>;

/**
 * A level as stored on a saved tree. `root_skill_ids` runs parallel to `root_skills`
 * and holds a stable id per skill, so progress survives renames. It is optional so
 * older trees still load; skill-ids.ts fills it in on read. The model never sees it.
 */
export const StoredSkillTreeLevelSchema = SkillTreeLevelSchema.extend({
  root_skill_ids: z.array(z.string()).optional(),
});
export type StoredSkillTreeLevel = z.infer<typeof StoredSkillTreeLevelSchema>;

export const SkillArchitectResponseSchema = z.object({
  core_philosophy: z.string(),
  skill_tree_levels: z.array(StoredSkillTreeLevelSchema).default([]),
  critical_bottleneck: z.string(),
  strategic_navigation: z.string(),
  status: z.string().optional(),
});
export type SkillArchitectResponse = z.infer<typeof SkillArchitectResponseSchema>;

// ---------------------------------------------------------------------------
// Persisted skill trees (stored in DATA_DIR/skill-architect/<id>.json)
// ---------------------------------------------------------------------------

/**
 * A full skill tree persisted server-side: the topic it was generated for plus
 * the complete generated response document.
 */
/** Inputs for regenerating a tree for the same topic. The topic itself is kept from the saved tree. */
export const RegenerateTreeInputSchema = z.object({
  current_proficiency: z.string().trim().min(3, "Current proficiency is required").max(500),
  target_mastery_level: z.string().trim().min(3, "Target mastery level is required").max(200),
  learning_constraints: z.string().trim().max(1000).default(""),
});
export type RegenerateTreeInput = z.infer<typeof RegenerateTreeInputSchema>;

/** The most recent AI progress update, kept on the tree so the learner sees it again. */
export const TreeUpdateSchema = z.object({
  progress_note: z.string(),
  summary: z.string(),
  next_steps: z.string(),
  created_at: z.string(),
});
export type TreeUpdate = z.infer<typeof TreeUpdateSchema>;

export const SkillArchitectTreeSchema = z.object({
  id: z.string().min(1),
  owner: z.string().min(1),
  /** The master subject the tree belongs to. Untagged trees belong to the oldest subject. */
  masterSubjectId: z.string().optional(),
  topic: z.string().min(1),
  created_at: z.string(),
  updated_at: z.string(),
  response: SkillArchitectResponseSchema,
  /** Root skills the learner has finished. Defaults to none for trees saved before progress tracking. */
  completed_skills: z.array(z.string()).default([]),
  last_update: TreeUpdateSchema.optional(),
  /** The answers the tree was built from, so regenerating does not ask for them again. */
  inputs: RegenerateTreeInputSchema.optional().catch(undefined),
});
export type SkillArchitectTree = z.infer<typeof SkillArchitectTreeSchema>;

/** Output of the AI progress update: the adjusted tree plus a read of progress and next steps. */
export const ProgressUpdateResultSchema = z.object({
  summary: z.string(),
  skill_tree_levels: z.array(SkillTreeLevelSchema),
  completed_skills: z.array(z.string()),
  next_steps: z.string(),
});
export type ProgressUpdateResult = z.infer<typeof ProgressUpdateResultSchema>;

export const PROGRESS_NOTE_MIN = 3;
export const PROGRESS_NOTE_MAX = 1000;

/** Name for a root skill added or renamed by the learner. */
export const SKILL_NAME_MAX = 200;
export const SkillNameSchema = z
  .string()
  .trim()
  .min(1, "Skill name is required")
  .max(SKILL_NAME_MAX, `Skill name must be ${SKILL_NAME_MAX} characters or fewer`);

/** Lightweight row for the saved-trees library list. */
export const SkillArchitectTreeSummarySchema = z.object({
  id: z.string(),
  topic: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  level_count: z.number(),
  root_skill_count: z.number(),
  done_count: z.number().optional(),
});
export type SkillArchitectTreeSummary = z.infer<typeof SkillArchitectTreeSummarySchema>;

/** Payload for persisting a freshly generated tree (id/owner/timestamps are added server-side). */
export const SaveTreeInputSchema = z.object({
  topic: z.string().trim().min(3, "Topic is required").max(200),
  response: SkillArchitectResponseSchema,
  inputs: RegenerateTreeInputSchema.optional().catch(undefined),
});
export type SaveTreeInput = z.infer<typeof SaveTreeInputSchema>;
