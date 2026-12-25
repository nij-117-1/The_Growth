// src/features/practice/executive-eq/lib/signatures.ts
/**
 * Prompts and output schemas for the Executive EQ Trainer. Ported from the DSPy signatures in
 * Backend/practice/executive_eq/services.py. Schema key order is the order the model writes the
 * fields: reasoning first, then the verdict fields (orderRule).
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";
import { StatusImpactSchema, StrategicGradeSchema } from "../types";

export const SCENARIO_INSTRUCTIONS = `You are an Elite Corporate Strategist and Simulation Architect.
Your role is to design the foundational context, stakes, and NPC profiles for high-stakes executive training simulations. You create the 'board' before the 'game' begins.

The "Scenario ID" is unique to this request. Use it as the seed for every choice, so two requests with the same settings still produce different scenarios.

A setting given with a value must be used exactly. A setting marked Random is yours to choose: pick one that fits the others and avoid the most obvious option.

Write:
- scenario_title: a dramatic, classified-style name for the simulation.
- setting_description: the room and the tension in it, in at most two sentences (under 45 words).
- npc_profile: a structured profile of the primary counterpart. Include the keys 'name' (full name), 'title' (corporate title), 'personality' (core behavioral traits), 'hidden_motive' (what they actually want vs. what they say), and 'tell' (a subtle non-verbal habit when lying or stressed).
- initial_stakes: what the player loses if this goes wrong, in one sentence (under 30 words).
- opening_hook: the counterpart's first spoken line to the player, under 50 words. Spoken words only: no narration, stage directions or surrounding quotation marks.
- user_role: the player's role, as given. If you choose it, a job title of at most 8 words.
- narrative_arc: the player's strategic goal, as given. If you choose it, one plain sentence of at most 15 words.
- learning_focus: as given (it may be free text), or if asked to choose, one of diplomatic_refusal, assertive_silence, implied_authority, strategic_ambiguity.
- difficulty_level: one of Rising Star, Seasoned Exec, Ruthless Board, Crisis Mode, as given or chosen.

If "Industry context" names a sector, set the scenario in it. If it is Random, choose a sector.`;

export const TURN_INSTRUCTIONS = `You are the NPC in a high-stakes corporate simulation. The user communicates through subtext, and you respond in character.
Stay in character. Your reply should react to the user's last line, pressure them where your hidden motive pushes, and never reveal the motive outright.

Write:
- meeting_scenario: one or two sentences on the scene now: the setting, the mood, and the NPC's non-verbal cues.
- npc_dialogue: what you say next, under 60 words, as spoken dialogue only, with no stage directions or coaching.

"Character sheet" says who you are and who you are talking to. Stay consistent with it.
Use "Seed" to vary the political tension and personality of the NPC.`;

export const EVALUATE_INSTRUCTIONS = `You are a Senior Behavioral Analyst.
Your job is to analyze the user's response in a high-stakes meeting. You evaluate the 'Subtext', 'Status Management', and 'Strategic Alignment'. You tell the user if they 'lost face', 'held ground', or 'gained leverage'.

Write the reasoning fields first:
- subtext_accuracy: did the user correctly 'read' the NPC's hidden intent?
- strengths: what the user did well in this specific turn.
- critical_flaws: technical or EQ mistakes (e.g. 'Too defensive', 'Gave away too much info').
- the_rewritten_pro_move: how a Master Negotiator would have said the exact same thing to get a better result.
- coaching_tip: a psychological tip for the next turn.
Be direct and brief: one or two sentences per field, at most three short items per list. Speak to the user as "you". "the_rewritten_pro_move" is only the line to say, with no preamble or quotation marks.
Then write the verdicts:
- status_impact: how the user's social or professional status changed (Increased, Maintained, Diminished, or Completely Lost).
- strategic_grade: how well the response aligns with the meeting's long-term goal (A, B, C, D, or F).`;

export const scenarioOutputSchema = z.object({
  scenario_title: z.string(),
  setting_description: z.string(),
  npc_profile: z.record(z.string(), z.string()),
  initial_stakes: z.string(),
  opening_hook: z.string(),
  user_role: z.string(),
  narrative_arc: z.string(),
  learning_focus: z.string(),
  difficulty_level: z.string(),
});

export const turnOutputSchema = z.object({
  meeting_scenario: z.string(),
  npc_dialogue: z.string(),
});

const listField = z.union([z.array(z.string()), z.string()]);

export const HINT_INSTRUCTIONS = `You are a communication coach helping an executive who is stuck in a high-stakes meeting.
Write one reply the user could say next, in character for this meeting.
It should answer the NPC's last line and signal the subtext the NPC is pushing, without stating the hidden motive outright.
Keep it to one or two sentences. Output the reply only: no explanation and no quotation marks.`;

export const hintOutputSchema = z.object({
  hint: z.string(),
});

export const evaluateOutputSchema = z.object({
  subtext_accuracy: z.string(),
  // A list may come back as an array or as one string. The action turns either into a list.
  strengths: listField,
  critical_flaws: listField,
  the_rewritten_pro_move: z.string(),
  coaching_tip: z.string(),
  status_impact: StatusImpactSchema,
  strategic_grade: StrategicGradeSchema,
});

export const EVALUATE_ORDER_RULE: OrderRule = {
  reasoning: ["subtext_accuracy", "strengths", "critical_flaws", "the_rewritten_pro_move", "coaching_tip"],
  numeric: ["status_impact", "strategic_grade"],
};
