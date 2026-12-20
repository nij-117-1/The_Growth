/**
 * Zod schemas + TypeScript types for the Project Recommender API
 * (Backend/learning/projects/api.md) and for the saved-project list.
 */
import { z } from "zod";
import { orRandom } from "@/lib/random-choice";

export const projectSizes = ["small", "medium", "large"] as const;
export const projectDifficultyLevels = ["beginner", "intermediate", "advanced"] as const;

export const ProjectSizeSchema = z.enum(projectSizes);
export const ProjectDifficultySchema = z.enum(projectDifficultyLevels);

/** Upper bound for titles sent back to the model so it can avoid repeats. */
export const MAX_EXCLUDED_TITLES = 200;

/** Learner feedback on ideas they rejected, sent to the model as guidance (max 1000 chars). */
export const MAX_FEEDBACK_CHARS = 1000;

export const ProjectRecommenderFormSchema = z.object({
  topic: z.string().trim().min(1, "Topic is required").max(200),
  project_size: orRandom(ProjectSizeSchema),
  difficulty_level: ProjectDifficultySchema,
  num_recommendations: z.number().int().min(1).max(10).default(3),
  custom_instructions: z.string().trim().max(1000, "Keep custom instructions under 1000 characters").default(""),
});
export type ProjectRecommenderFormValues = z.infer<typeof ProjectRecommenderFormSchema>;

/** Form values plus the titles the model must not repeat ("generate more" / "regenerate"). */
export const ProjectGenerateInputSchema = ProjectRecommenderFormSchema.extend({
  exclude_titles: z.array(z.string().trim().min(1).max(200)).max(MAX_EXCLUDED_TITLES).default([]),
  feedback_notes: z.string().max(MAX_FEEDBACK_CHARS).default(""),
});
export type ProjectGenerateInput = z.infer<typeof ProjectGenerateInputSchema>;

export const ProjectRecommenderRequestSchema = z.object({
  topic: z.string().trim().min(1),
  project_size: ProjectSizeSchema,
  difficulty_level: ProjectDifficultySchema,
  num_recommendations: z.number().int().min(1).max(10).optional(),
  custom_instructions: z.string().max(1000).optional(),
  exclude_titles: z.array(z.string().min(1).max(200)).max(MAX_EXCLUDED_TITLES).optional(),
  feedback_notes: z.string().max(MAX_FEEDBACK_CHARS).optional(),
});
export type ProjectRecommenderRequest = z.infer<typeof ProjectRecommenderRequestSchema>;

export const ProjectRecommendationSchema = z.object({
  title: z.string(),
  description: z.string(),
  key_concepts: z.array(z.string()).default([]),
  estimated_hours: z.number().optional(),
  prerequisites: z.array(z.string()).default([]),
  deliverables: z.array(z.string()).default([]),
  stretch_goals: z.array(z.string()).default([]),
});
export type ProjectRecommendation = z.infer<typeof ProjectRecommendationSchema>;

export const ProjectRecommenderResponseSchema = z.object({
  projects: z.array(ProjectRecommendationSchema).default([]),
  advice: z.string().optional(),
  /** How many ideas the model repeated and the server removed. Set by the server, not the model. */
  repeats_removed: z.number().int().min(0).optional(),
});
export type ProjectRecommenderResponse = z.infer<typeof ProjectRecommenderResponseSchema>;

// ---- Saved projects (per user, per master subject) ----

export const SavedProjectCommentSchema = z.object({
  id: z.string(),
  text: z.string().trim().min(1).max(2000),
  createdAt: z.string(),
});
export type SavedProjectComment = z.infer<typeof SavedProjectCommentSchema>;

const LIST_ITEM = z.string().trim().min(1).max(300);
const LIST_MAX = 50;

export const PROJECT_STATUSES = ["not_started", "in_progress", "done"] as const;
export const ProjectStatusSchema = z.enum(PROJECT_STATUSES);
export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  done: "Done",
};

export const SavedProjectSchema = z.object({
  id: z.string(),
  owner: z.string(),
  masterSubjectId: z.string().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).default(""),
  key_concepts: z.array(LIST_ITEM).max(LIST_MAX).default([]),
  estimated_hours: z.number().int().min(1).max(10000).nullable().optional(),
  prerequisites: z.array(LIST_ITEM).max(LIST_MAX).default([]),
  deliverables: z.array(LIST_ITEM).max(LIST_MAX).default([]),
  stretch_goals: z.array(LIST_ITEM).max(LIST_MAX).default([]),
  comments: z.array(SavedProjectCommentSchema).default([]),
  /** Older saved projects have no status; they are read as not started. */
  status: ProjectStatusSchema.default("not_started"),
  completedAt: z.string().nullable().default(null),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type SavedProject = z.infer<typeof SavedProjectSchema>;

/** Fields the user can edit by hand, plus status. Comments have their own actions. */
export const SavedProjectPatchSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(200),
    description: z.string().max(2000),
    key_concepts: z.array(LIST_ITEM).max(LIST_MAX),
    estimated_hours: z.number().int().min(1).max(10000).nullable(),
    prerequisites: z.array(LIST_ITEM).max(LIST_MAX),
    deliverables: z.array(LIST_ITEM).max(LIST_MAX),
    stretch_goals: z.array(LIST_ITEM).max(LIST_MAX),
    status: ProjectStatusSchema,
  })
  .partial();
export type SavedProjectPatch = z.infer<typeof SavedProjectPatchSchema>;

export const SaveProjectsInputSchema = z.object({
  projects: z.array(ProjectRecommendationSchema).min(1).max(100),
});
export type SaveProjectsInput = z.infer<typeof SaveProjectsInputSchema>;
