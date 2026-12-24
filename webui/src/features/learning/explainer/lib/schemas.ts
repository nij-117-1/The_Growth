// src/features/learning/explainer/lib/schemas.ts
/**
 * Output schemas (zod) for each Explainer step. The property order matches the
 * order the model writes the fields. None of these outputs has a numeric or
 * verdict field, so no orderRule is needed. Socratic question count is set per request.
 */
import { z } from "zod";

const text = z.string().min(1);

export const explainOutput = z.object({
  explanation: text,
  key_takeaway: text,
});

/** Roadmap first pass: a short overview and the main point of each concept, no deep detail yet. */
export const roadmapPointsOutput = z.object({
  summary: text,
  knowledge_roadmap: z.array(z.object({ concept: text, main_point: text })).min(1),
});

/** Roadmap second pass: detail for one concept, written only when the learner asks for it. */
export const roadmapDetailOutput = z.object({
  detailed_explanation: text,
  practical_example: text,
});

export const feynmanOutput = z.object({
  explanation: text,
  key_metaphors: z.array(text).min(1),
  fun_analogy: text,
});

/** Exactly `count` questions, as the user asked. */
export function socraticOutput(count: number) {
  return z.object({
    pedagogical_goal: text,
    questions_for_discovery: z
      .array(
        z.object({
          question_text: text,
          cognitive_challenge: text,
          guiding_hint: z.string(),
        }),
      )
      .length(count),
  });
}

export const answerCheckOutput = z.object({
  what_works: text,
  what_is_missing: text,
  next_question: text,
});

export const curriculumOutput = z.object({
  rationale: text,
  the_crux: text,
  learning_roadmap: z
    .array(z.object({ phase: text, description: text, learning_objective: text }))
    .min(1),
  suggested_focus: text,
});

export const journeyPlanOutput = z.object({
  knowledge_graph_outline: z.array(text).min(5).max(8),
  core_prerequisites: z.array(text).min(1),
});

export const journeyChapterOutput = z.object({
  technical_explanation: text,
  key_terms: z.array(text).min(1),
  mental_model_analogy: text,
});
