// src/features/learning/explainer/types/index.ts
/**
 * Zod schemas + TypeScript interfaces for every Explainer API endpoint.
 * Schemas validate both the outgoing request bodies (in server actions and
 * route handlers) and the incoming responses, keeping types strict.
 */
import { z } from "zod";

export const expertiseLevels = ["beginner", "intermediate", "expert"] as const;
export const explanationStyles = ["academic", "practical", "with examples"] as const;
export const roadmapStyles = ["academic", "practical", "with examples", "conceptual"] as const;
export const userLevels = ["beginner", "intermediate", "advanced", "expert"] as const;
export const questionCategories = [
  "conceptual-bridge",
  "counterfactual",
  "first-principles",
  "applied-case-study",
  "reductio-ad-absurdum",
] as const;

// The backend accepts any value for these fields ("any value accepted"), so
// the schemas are free-form strings. The `*Options` lists above remain as
// suggested presets for the dropdown UIs.
const freeTextLevelSchema = z.string().trim().min(1, "Required").max(100);

export const ExpertiseLevelSchema = freeTextLevelSchema;
export const ExplanationStyleSchema = freeTextLevelSchema;
export const RoadmapStyleSchema = freeTextLevelSchema;
export const UserLevelSchema = freeTextLevelSchema;
export const QuestionCategorySchema = freeTextLevelSchema;

// ---------------------------------------------------------------------------
// Request schemas
// ---------------------------------------------------------------------------

export const ExplainRequestSchema = z.object({
  topic: z.string().trim().min(1, "Topic is required").max(200),
  expertise_level: ExpertiseLevelSchema.default("intermediate"),
  context: z.string().trim().max(2000).optional().default(""),
  /** A follow-up about an earlier answer. */
  follow_up: z.string().trim().max(500).optional(),
  /** The earlier answer the follow-up is about. Sent to the model, not stored in the thread. */
  previous: z.string().max(6000).optional(),
});

export const TutorialRequestSchema = z.object({
  topic: z.string().trim().min(1, "Topic is required").max(200),
  expertise_level: ExpertiseLevelSchema,
  explanation_style: ExplanationStyleSchema,
});

/** One chapter of the tutorial. `learner_request` is what the learner asked to see in it. */
export const TutorialChapterRequestSchema = z
  .object({
    topic: z.string().trim().min(1, "Topic is required").max(200),
    expertise_level: ExpertiseLevelSchema,
    explanation_style: ExplanationStyleSchema,
    outline: z.array(z.string().trim().min(1)).min(1).max(12),
    chapter_index: z.number().int().min(0),
    learner_request: z.string().trim().max(1000).optional().default(""),
  })
  .refine((value) => value.chapter_index < value.outline.length, {
    message: "Chapter is outside the outline",
    path: ["chapter_index"],
  });

/** One expanded concept from the roadmap. */
export const RoadmapDetailRequestSchema = z.object({
  topic: z.string().trim().min(1, "Topic is required").max(200),
  expertise_level: ExpertiseLevelSchema,
  explanation_style: RoadmapStyleSchema,
  concept: z.string().trim().min(1, "Concept is required").max(200),
  main_point: z.string().trim().max(500).optional().default(""),
});

export const AtoZRequestSchema = z.object({
  topic: z.string().trim().min(1, "Topic is required").max(200),
  expertise_level: ExpertiseLevelSchema,
  explanation_style: RoadmapStyleSchema,
});

export const FeynmanRequestSchema = z.object({
  complex_topic: z.string().trim().min(1, "Topic is required").max(200),
  target_age: z.coerce.number().int().min(3).max(25).default(5),
});

export const OrchestratorRequestSchema = z.object({
  topic: z.string().trim().min(1, "Topic is required").max(200),
  expertise: z.string().trim().max(80).optional().default("Undergraduate"),
});

export const SocraticRequestSchema = z.object({
  topic: z.string().trim().min(1, "Topic is required").max(200),
  context: z.string().trim().max(5000).optional().default(""),
  user_instructions: z.string().trim().max(1000).optional().default(""),
  level: ExpertiseLevelSchema.default("intermediate"),
  question_category: QuestionCategorySchema,
  num_questions: z.coerce.number().int().min(1).max(10).default(3),
});

export const CurriculumRequestSchema = z.object({
  topic: z.string().trim().min(1, "Topic is required").max(200),
  context: z.string().trim().min(1, "Source material is required").max(5000),
  past_learning: z.string().trim().min(1, "Summary of past learning is required").max(2000),
  user_level: UserLevelSchema,
  user_hopes: z.string().trim().min(1, "What you want to achieve is required").max(1000),
  additional_instructions: z.string().trim().max(1000).optional().default(""),
});

/** "Check my answer": the learner's own words, judged against a reference. */
export const answerCheckKinds = ["socratic", "teach-back", "bridge"] as const;

export const AnswerCheckRequestSchema = z.object({
  kind: z.enum(answerCheckKinds),
  topic: z.string().trim().min(1).max(500),
  prompt: z.string().trim().min(1).max(2000),
  reference: z.string().max(8000).default(""),
  answer: z.string().trim().min(1, "Write your answer first").max(4000),
});

// ---------------------------------------------------------------------------
// Response schemas
// ---------------------------------------------------------------------------

export const ExplainResponseSchema = z.object({
  explanation: z.string(),
  key_takeaway: z.string(),
});

export const TutorialResponseSchema = z.object({
  full_explanation: z.string(),
});

export const AtoZResponseSchema = z.object({
  summary: z.string(),
  knowledge_roadmap: z
    .array(z.object({ concept: z.string(), explanation: z.string() }))
    .default([]),
  practical_takeaway: z.string(),
});

export const FeynmanResponseSchema = z.object({
  explanation: z.string(),
  key_metaphors: z.array(z.string()).default([]),
  fun_analogy: z.string(),
});

export const SocraticResponseSchema = z.object({
  pedagogical_goal: z.string(),
  question_category: z.string(),
  questions_for_discovery: z
    .array(
      z.object({
        question_text: z.string(),
        cognitive_challenge: z.string(),
        guiding_hint: z.string(),
      })
    )
    .default([]),
});

export const CurriculumResponseSchema = z.object({
  session_id: z.string().optional(),
  rationale: z.string(),
  the_crux: z.string(),
  learning_roadmap: z
    .array(
      z.object({
        phase: z.string(),
        description: z.string(),
        learning_objective: z.string(),
      })
    )
    .default([]),
  suggested_focus: z.string(),
});

export const OrchestratorPlanEventSchema = z.object({
  titles: z.array(z.string()).default([]),
  prerequisites: z.array(z.string()).default([]),
});

export const OrchestratorChapterEventSchema = z.object({
  index: z.number().int(),
  title: z.string(),
  content: z.string(),
  analogy: z.string().optional(),
  jargon: z.array(z.string()).default([]),
});

// ---------------------------------------------------------------------------
// Inferred TypeScript types (prefer interfaces for public API shapes)
// ---------------------------------------------------------------------------

export type ExpertiseLevel = z.infer<typeof ExpertiseLevelSchema>;
export type ExplanationStyle = z.infer<typeof ExplanationStyleSchema>;
export type RoadmapStyle = z.infer<typeof RoadmapStyleSchema>;
export type UserLevel = z.infer<typeof UserLevelSchema>;
export type QuestionCategory = z.infer<typeof QuestionCategorySchema>;

export type ExplainRequest = z.input<typeof ExplainRequestSchema>;
export type TutorialRequest = z.input<typeof TutorialRequestSchema>;
export type AtoZRequest = z.input<typeof AtoZRequestSchema>;
export type FeynmanRequest = z.input<typeof FeynmanRequestSchema>;
export type OrchestratorRequest = z.input<typeof OrchestratorRequestSchema>;
export type SocraticRequest = z.input<typeof SocraticRequestSchema>;
export type CurriculumRequest = z.input<typeof CurriculumRequestSchema>;

export interface ExplainResponse {
  explanation: string;
  key_takeaway: string;
}

export type TutorialChapterRequest = z.input<typeof TutorialChapterRequestSchema>;
export type RoadmapDetailRequest = z.input<typeof RoadmapDetailRequestSchema>;

/** Tutorial plan: the chapter outline, returned fast before any chapter is written. */
export interface TutorialPlanResponse {
  knowledge_graph_outline: string[];
  core_prerequisites: string[];
  /** The style actually used (a random pick is resolved once, so every chapter matches). */
  explanation_style: string;
}

export interface TutorialChapterBody {
  technical_explanation: string;
  key_terms: string[];
  mental_model_analogy: string;
}

export interface TutorialChapter extends TutorialChapterBody {
  title: string;
  learner_request: string;
}

/** Everything the tutorial page keeps between chapters. Saved as the draft result. */
export interface TutorialState {
  topic: string;
  expertise_level: string;
  explanation_style: string;
  outline: string[];
  prerequisites: string[];
  chapters: TutorialChapter[];
}

export interface RoadmapPointBrief {
  concept: string;
  main_point: string;
}

export interface RoadmapPointsResponse {
  summary: string;
  knowledge_roadmap: RoadmapPointBrief[];
  explanation_style: string;
}

export interface RoadmapDetail {
  detailed_explanation: string;
  practical_example: string;
}

export interface RoadmapPoint extends RoadmapPointBrief {
  detail: RoadmapDetail | null;
}

/** Everything the roadmap page keeps. Expanded details are added one by one. */
export interface RoadmapState {
  topic: string;
  expertise_level: string;
  explanation_style: string;
  summary: string;
  knowledge_roadmap: RoadmapPoint[];
}

export type AnswerCheckRequest = z.input<typeof AnswerCheckRequestSchema>;

export interface AnswerFeedback {
  what_works: string;
  what_is_missing: string;
  next_question: string;
}

/** The learner's answer and the feedback on it, saved with the result. */
export interface LearnerReply {
  answer: string;
  feedback?: AnswerFeedback;
}

export interface FeynmanResponse {
  explanation: string;
  key_metaphors: string[];
  fun_analogy: string;
  /** The learner's own explanation (additive, absent on older results). */
  teach_back?: LearnerReply;
}

export interface SocraticQuestion {
  question_text: string;
  cognitive_challenge: string;
  guiding_hint: string;
}

export interface SocraticResponse {
  pedagogical_goal: string;
  question_category: string;
  questions_for_discovery: SocraticQuestion[];
  /** The learner's answers, keyed by question index (additive). */
  replies?: Record<string, LearnerReply>;
}

export interface RoadmapPhase {
  phase: string;
  description: string;
  learning_objective: string;
}

export interface CurriculumResponse {
  session_id?: string;
  rationale: string;
  the_crux: string;
  learning_roadmap: RoadmapPhase[];
  suggested_focus: string;
}

export interface OrchestratorPlan {
  titles: string[];
  prerequisites: string[];
}

export interface OrchestratorChapter {
  index: number;
  title: string;
  content: string;
  analogy?: string;
  jargon: string[];
}
