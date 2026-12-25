// src/features/practice/debate/lib/generate.ts
/**
 * Server-only debate pipelines for the persona builder and the judge. Replaces the Python
 * DebateService.create_persona and DebateService.judge_debate. Each is one forced tool call through
 * runStructured. Turns (multi-turn) are in turn.ts. Session state stays in the browser.
 */
import { UserFacingError } from "@/lib/action-result";
import "server-only";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type OrderRule } from "@/features/ai/lib/structured";
import type { JudgeRequest, JudgeResponse, PersonaFormValues, PersonaResponse } from "../types";
import { JUDGE_INSTRUCTIONS, PERSONA_INSTRUCTIONS } from "./instructions";
import { judgeOutput, personaOutput } from "./schemas";

const TEMPERATURE = 0.6;

const PERSONA_ORDER: OrderRule = {
  reasoning: ["persona_name", "system_prompt", "strategic_priorities", "core_values", "linguistic_quirks"],
  numeric: ["overall_stance"],
};
const JUDGE_ORDER: OrderRule = {
  reasoning: ["strongest_argument", "weakest_argument", "reasoning", "judge_comments"],
  numeric: ["winner", "pro_score", "con_score"],
};

function clampScore(value: number): number {
  return Math.max(0, Math.min(10, Math.trunc(value)));
}

/** Builds a debate persona (system prompt and strategy) for one side. */
export async function generatePersona(
  input: Omit<PersonaFormValues, "influences"> & { influences: string[] },
): Promise<PersonaResponse> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    temperature: TEMPERATURE,
    instructions: PERSONA_INSTRUCTIONS,
    sections: [
      { label: "Character archetype", value: input.archetype },
      { label: "Speech style", value: input.style },
      { label: "Rhetorical intensity (1-10)", value: String(input.intensity) },
      { label: "Intellectual influences", value: input.influences.join(", ") },
      { label: "Debate topic", value: input.topic },
      { label: "Side", value: input.side },
      { label: "Custom constraints", value: input.custom_constraints },
    ],
    schema: personaOutput,
    orderRule: PERSONA_ORDER,
    toolName: "return_debate_persona",
    toolDescription: "Return the persona's name, system prompt and traits first, then its overall stance.",
  });
  if (!result.ok) throw new UserFacingError(result.error);

  const data = result.data;
  return {
    persona: {
      persona_name: data.persona_name,
      system_prompt: data.system_prompt,
      overall_stance: data.overall_stance,
      strategic_priorities: data.strategic_priorities,
      core_values: data.core_values,
      linguistic_quirks: data.linguistic_quirks,
    },
    status: "success",
  };
}

/** Scores a finished debate from both transcripts and names the strongest and weakest points. */
export async function judgeTranscripts(input: JudgeRequest): Promise<JudgeResponse> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    temperature: TEMPERATURE,
    instructions: JUDGE_INSTRUCTIONS,
    sections: [
      { label: "Debate topic", value: input.topic },
      { label: "Pro transcript", value: input.pro_transcript },
      { label: "Con transcript", value: input.con_transcript },
    ],
    schema: judgeOutput,
    orderRule: JUDGE_ORDER,
    toolName: "return_debate_verdict",
    toolDescription: "Return the arguments, reasoning and comments first, then the winner and the scores.",
  });
  if (!result.ok) throw new UserFacingError(result.error);

  const data = result.data;
  return {
    pro_score: clampScore(data.pro_score),
    con_score: clampScore(data.con_score),
    strongest_argument: data.strongest_argument,
    weakest_argument: data.weakest_argument,
    winner: data.winner,
    reasoning: data.reasoning,
    judge_comments: data.judge_comments,
    status: "success",
  };
}
