// src/features/learning/milestones/lib/suggest.ts
/** Server-only model call that suggests milestones. Nothing is saved here. */
import "server-only";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import type { ActiveMasterSubject } from "@/features/master-subject/types";
import type { Milestone, SuggestionBatch } from "../types";
import { SUGGESTION_ORDER, SuggestionSchema, normalizeSuggestions, suggestionInstructions, type SuggestionContext } from "./suggestions";
import type { NodeInfo } from "./tree-link";

export interface SuggestInput extends SuggestionContext {
  /** The skill-tree skill this is for, when the learner picked one. */
  node: NodeInfo | null;
  treeTopic: string | null;
  subject: ActiveMasterSubject | null;
  existing: readonly Milestone[];
}

export async function runMilestoneSuggestion(input: SuggestInput): Promise<SuggestionBatch> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const nodeText = input.node
    ? [
        `Skill: ${input.node.name}`,
        `Level: ${input.node.levelName}`,
        `How it works: ${input.node.howItWorks}`,
        `Proof of mastery: ${input.node.proofOfMastery}`,
        `Unlock condition: ${input.node.unlockCondition}`,
      ].join("\n")
    : null;
  const existing = input.existing.map((m) => `- ${m.title}: ${m.criterion}`).join("\n");
  const result = await runStructured({
    client,
    modelName,
    instructions: suggestionInstructions(input.subject?.kind),
    sections: [
      { label: "Topic or skill", value: input.skill },
      { label: "Skill tree", value: input.treeTopic },
      { label: "Skill tree skill", value: nodeText },
      { label: "Milestones the learner already has", value: existing || null },
    ],
    schema: SuggestionSchema,
    toolName: "return_milestones",
    toolDescription: "Return the ordered level-up milestones with observable criteria and verification methods.",
    orderRule: { reasoning: SUGGESTION_ORDER.reasoning, numeric: SUGGESTION_ORDER.numeric },
    temperature: 0.5,
    masterSubject: input.subject,
  });
  if (!result.ok) throw new Error(result.error);
  const batch = normalizeSuggestions(result.data, input, input.existing.map((m) => m.title));
  if (batch.suggestions.length === 0) throw new Error("The model did not return usable milestones. Try again.");
  return batch;
}
