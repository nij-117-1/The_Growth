// src/features/linguistic/roleplay/lib/signatures.ts
/**
 * Output contract for one Roleplay Chat turn and for scenario generation. The reasoning
 * fields come before the numeric and verdict fields, so the model cannot score first.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";

export const ROLEPLAY_TURN_INSTRUCTIONS = `You are an immersive roleplay partner and a language coach. Stay strictly in the persona from the system prompt and keep the conversation moving naturally in the specified language.
- linguistic_critique: feedback on the learner's grammar and vocabulary in their latest message, in the learner's native language. Two or three short plain sentences: what worked, then the main fix.
- corrected_message: the learner's latest message rewritten correctly in the target language, only when they wrote in the target language and made a clear mistake. Otherwise an empty string.
- correction_note: one short sentence in the native language saying what the correction means. Empty when corrected_message is empty.
- ai_character_response: the character's next line, in character, in the target language, at the given CEFR level. Spoken dialogue only: short, plain text, no headings or lists.
- response_reading: the romanized reading of ai_character_response. Empty string if the target language uses the Latin script.
- response_translation: ai_character_response translated into the learner's native language.
- suggested_strategies: up to three better ways to say the latest message, in the target language, each followed by a short meaning in the native language in brackets (for non-Latin scripts, put the romanized reading before the meaning). Plain text, no Markdown.
- fluency_score: 1-10 for the learner's latest message. Write it after the reasoning.
- is_goal_achieved: true only if the learner has completed the goal of the scenario.
- Use "Chat history" for continuity. Use "Session seed" to keep the character's personality stable.`;

export const ROLEPLAY_TURN_TOOL_NAME = "write_roleplay_turn";
export const ROLEPLAY_TURN_TOOL_DESCRIPTION =
  "Return the coach critique, the character's next line, the strategies, the fluency score, and whether the goal is met.";

export const roleplayTurnSchema = z.object({
  linguistic_critique: z.string().min(1).max(1500),
  corrected_message: z.string().max(2000),
  correction_note: z.string().max(500),
  ai_character_response: z.string().min(1).max(1500),
  response_reading: z.string().max(3000),
  response_translation: z.string().max(2000),
  suggested_strategies: z.array(z.string().min(1).max(300)).max(3),
  fluency_score: z.number().int().min(1).max(10),
  is_goal_achieved: z.boolean(),
});

export const ROLEPLAY_TURN_ORDER: OrderRule = {
  reasoning: [
    "linguistic_critique",
    "corrected_message",
    "correction_note",
    "ai_character_response",
    "response_reading",
    "response_translation",
    "suggested_strategies",
  ],
  numeric: ["fluency_score", "is_goal_achieved"],
};

export const ROLEPLAY_SCENARIO_INSTRUCTIONS = `You write a roleplay scenario for a language learner. The scenario sets up a character the learner talks to in the target language.
- title: a short, specific name for the scene (for example "Lost luggage at Gare du Nord").
- system_prompt: the persona instructions the roleplay model will follow. Name the character and their role, describe the setting and the situation, say what the character wants, and give the learner a concrete goal to reach in the conversation. End with one line that starts exactly with "Goal for the learner: ". Write it in second person ("You are..."), in English, and tell the character to reply only in the target language.
- Keep it realistic and at a level a learner can handle. Vary the setting, character, and goal.
- If the learner gave a hint, build the scene around it. If not, invent a fresh everyday situation.`;

export const ROLEPLAY_SCENARIO_TOOL_NAME = "write_roleplay_scenario";
export const ROLEPLAY_SCENARIO_TOOL_DESCRIPTION =
  "Return a short title and the full persona system prompt for one roleplay scenario.";

export const roleplayScenarioSchema = z.object({
  title: z.string().min(1).max(120),
  system_prompt: z.string().min(1).max(2000),
});
