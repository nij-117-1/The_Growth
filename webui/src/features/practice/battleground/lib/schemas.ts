// src/features/practice/battleground/lib/schemas.ts
/**
 * Output schemas for the battleground model calls. Every field is a plain string, string
 * list, number or boolean. There are no free-form maps, and the opponent's tactic must be one of
 * a fixed list. Each call is one forced tool call:
 *  - setupOutput: settings, user, opponent, scenario and starting health.
 *  - openingOutput: the first challenge.
 *  - roundOutput: judges the user's move, then sets the opponent's next tactic and challenge.
 *  - debriefOutput: the after-action review of a finished battle.
 * Reasoning fields come before numbers (see the order rules in generate.ts). Numeric ranges are
 * stated in the descriptions and enforced by clamps after the call, so a slightly off number does
 * not fail the whole battle.
 */
import { z } from "zod";
import { BattleDifficultySchema, BattleTacticSchema } from "../types";

const settingsUsed = {
  domain_used: z.string().min(1).describe("The battleground domain. If the input was Random, choose one and name it."),
  expertise_used: z.string().describe("The user's expertise. If the input was Random, choose one."),
  style_used: z.string().describe("The user's combat style. If the input was Random, choose one."),
  difficulty_assigned: BattleDifficultySchema.describe(
    "easy, medium or hard. If the input was Random, choose one. It sets the health ranges.",
  ),
};

export const setupOutput = z.object({
  ...settingsUsed,
  user_profile: z
    .string()
    .describe("Two sentences: the user's callsign and rank, then one strength and one weakness."),
  opponent_profile: z
    .string()
    .describe("Two sentences: who the opponent is, its signature tactic, and the user weakness it targets."),
  opponent_strategy: z.string().describe("One sentence: the overall plan this opponent will use against this user."),
  first_impression: z.string().describe("One sentence: how the opponent sees the user after reconnaissance."),
  scenario_context: z.string().min(1).describe("Background of 2-3 short sentences that sets the stage."),
  terrain: z
    .string()
    .describe("At most two short sentences: the setting, conditions and main hazard."),
  mission_objective: z.string().describe("One sentence: what victory means for the user."),
  rules_of_engagement: z.array(z.string()).describe("2-4 short rules that limit what either side may do."),
  initial_user_health: z.number().describe("Integer 50-100. Higher when the user's profile fits the domain."),
  initial_opponent_health: z.number().describe("Integer 60-100. Easy 60-70, medium 75-85, hard 90-100."),
});

/** The next challenge, shared by the opening and every round. */
const challengeFields = {
  tactic_type: BattleTacticSchema.describe("The opponent's tactic for this challenge. Pick exactly one name from the list."),
  briefing: z.string().describe("At most two short sentences: the situation the user is in now."),
  challenge: z.string().describe("One short sentence: what the user must accomplish this round."),
  question: z.string().describe("One sentence: the decision the user has to make."),
  constraints: z.array(z.string()).describe("2-3 limits on time, resources or rules, each under ten words."),
  intel: z
    .string()
    .describe("The intelligence the user must analyse, as plain text: a Markdown bullet list of 2-4 items, each under twenty words, for example '- Intercepted comms: ...'."),
};

export const openingOutput = z.object({
  tactic_reason: z.string().describe("Why the opponent opens with this tactic."),
  learning_log: z.string().describe("What the opponent now knows about how the user operates."),
  ...challengeFields,
});

export const roundOutput = z.object({
  feedback: z.string().describe("Two or three sentences critiquing the user's move against the challenge."),
  stronger_move: z
    .string()
    .describe("At most two short sentences: a concrete stronger move for this challenge and why it works better."),
  narrative: z.string().describe("Two sentences: what happens in the story because of the move."),
  battlefield_shift: z.string().describe("One sentence: how the situation changed."),
  termination_reason: z.string().describe("Why the battle ends, or an empty string if it continues."),
  tactic_reason: z.string().describe("Why the opponent picks its next tactic, given the user's move."),
  learning_log: z.string().describe("The opponent's updated notes on how the user operates."),
  ...challengeFields,
  score: z
    .number()
    .describe("0.0 to 1.0. How well the move fits the challenge, uses resources and adapts to the opponent."),
  health_impact_user: z
    .number()
    .describe("Integer -50 to +10: change to the user's health. Negative means damage taken."),
  health_impact_opponent: z
    .number()
    .describe("Integer -30 to 0: change to the opponent's health. Negative means damage dealt."),
  is_terminated: z.boolean().describe("True only for a decisive result: a catastrophic failure or a clear win."),
});

export const debriefOutput = z.object({
  summary: z.string().describe("Two or three sentences: how the user decided under pressure and why it ended this way."),
  strengths: z.array(z.string()).describe("1-3 things the user did well, each naming the round."),
  mistakes: z.array(z.string()).describe("1-3 decisions that cost the user, each naming the round."),
  opponent_read: z.string().describe("Two sentences: the habit of the user an opponent could exploit."),
  drills: z
    .array(
      z.object({
        title: z.string().describe("A short name for the skill, at most six words."),
        how: z.string().describe("Two or three sentences: what to do differently next time, and how to practise it."),
      }),
    )
    .describe("2-3 things to practise next."),
});
