// src/features/learning/explainer/lib/journey.ts
/**
 * Server-only generator for the "Orchestrated Journey" stream. Replaces the Python
 * OrchestratorService.stream_atoz_journey. One LLM call plans the chapters, then one
 * call per chapter writes it. Events have the same names and payloads the client
 * hook (hooks/useOrchestrateStream.ts) expects: plan, chapter, done, error.
 */
import "server-only";
import { JOURNEY_CHAPTER_INSTRUCTIONS, JOURNEY_PLAN_INSTRUCTIONS } from "./prompts";
import { journeyChapterOutput, journeyPlanOutput } from "./schemas";
import { runExplainerStep, type ExplainerLlm } from "./run";
import type { OrchestratorChapter, OrchestratorPlan } from "../types";

export type JourneyEvent =
  | { event: "plan"; data: OrchestratorPlan }
  | { event: "chapter"; data: OrchestratorChapter }
  | { event: "done"; data: string }
  | { event: "error"; data: string };

/**
 * Yields plan, then one chapter per outline item, then done. Any failure becomes a
 * single error event (the stream still returns 200, as the Python service did).
 * Stops between chapters if isCancelled() returns true (the client disconnected).
 */
export async function* streamAtoZJourney(
  llm: ExplainerLlm,
  topic: string,
  expertise: string,
  isCancelled: () => boolean = () => false,
): AsyncGenerator<JourneyEvent> {
  try {
    const plan = await runExplainerStep(llm, {
      instructions: JOURNEY_PLAN_INSTRUCTIONS,
      sections: [
        { label: "Topic", value: topic },
        { label: "Depth level", value: expertise },
      ],
      schema: journeyPlanOutput,
      toolName: "plan_journey",
      toolDescription: "Return the chapter outline and the prerequisites for the topic.",
    });

    yield {
      event: "plan",
      data: { titles: plan.knowledge_graph_outline, prerequisites: plan.core_prerequisites },
    };

    for (const [position, chapter] of plan.knowledge_graph_outline.entries()) {
      if (isCancelled()) return;

      const detail = await runExplainerStep(llm, {
        instructions: JOURNEY_CHAPTER_INSTRUCTIONS,
        sections: [
          { label: "Full topic", value: topic },
          { label: "Current chapter", value: chapter },
          { label: "Other chapters in this journey", value: plan.knowledge_graph_outline.join("\n") },
          { label: "Depth level", value: expertise },
        ],
        schema: journeyChapterOutput,
        toolName: "write_chapter",
        toolDescription: "Return the deep-dive explanation, key terms, and analogy for one chapter.",
      });

      yield {
        event: "chapter",
        data: {
          index: position + 1,
          title: chapter,
          content: detail.technical_explanation,
          analogy: detail.mental_model_analogy,
          jargon: detail.key_terms,
        },
      };
    }

    yield { event: "done", data: "Journey complete." };
  } catch (error) {
    yield {
      event: "error",
      data: error instanceof Error ? error.message : "The journey could not be generated.",
    };
  }
}
