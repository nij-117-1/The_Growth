// src/features/practice/battleground/lib/schemas.ts
/**
 * Output schemas for each battleground model step. Property order is the order the model writes
 * the fields: reasoning and text first, then numbers and labels (see the orderRule in generate.ts).
 * Field guidance from the Python OutputField descriptions is kept in .describe().
 */
import { z } from "zod";

const looseMap = z.record(z.string(), z.unknown());
const textMap = z.record(z.string(), z.string());

export const userProfileOutput = z.object({
  user_profile: looseMap.describe(`Structured combat profile:
- 'callsign': Official military-style callsign
- 'rank': Starting rank/title appropriate to background
- 'specializations': List of 2-4 skill areas
- 'strengths': List of 2-3 combat strengths
- 'weaknesses': List of 1-2 exploitable vulnerabilities
- 'available_loadout': List of 3-5 starting equipment/abilities
- 'combat_doctrine': Formalized combat philosophy (1 sentence)`),
});

export const opponentOutput = z.object({
  opponent_profile: looseMap.describe(`Complete adversary profile:
- 'name': Opponent name/callsign (intimidating and memorable)
- 'title': Role/rank/designation
- 'capabilities': Dict mapping capability areas to levels (1-10)
- 'motives': Strategic objectives (what they want to achieve)
- 'personality': 2-3 behavioral traits that define their decision-making
- 'adaptability_style': How they learn and counter the user
- 'signature_tactics': List of 3 preferred tactical approaches
- 'weaknesses': 1-2 exploitable vulnerabilities (fewer on hard difficulty)
- 'available_resources': List of assets/forces at their disposal`),
  opponent_strategy: z
    .string()
    .describe("Overall strategic approach this opponent will use against this specific user."),
  first_impression: z
    .string()
    .describe("How the opponent perceives the user after initial reconnaissance."),
});

export const scenarioOutput = z.object({
  scenario_context: z.string().describe("Rich narrative background (3-5 sentences) setting the stage."),
  battlefield_environment: textMap.describe(`Environment details:
- 'terrain': Physical/virtual terrain description
- 'weather_conditions': Environmental factors affecting operations
- 'time_of_day': Affects visibility and operations
- 'hazards': Environmental dangers present
- 'strategic_points': Key locations that provide advantages`),
  evaluation_criteria: textMap.describe(`Metrics for scoring each round. Dict of 3-4 criteria:
e.g., {'tactical_accuracy': 'How well the response addresses the threat',
       'resource_efficiency': 'Conservation of assets while achieving objectives',
       'adaptability': 'Ability to handle unexpected developments'}`),
  mission_objective: z
    .string()
    .describe("The user's overall mission goal — what constitutes victory."),
  rules_of_engagement: z
    .array(z.string())
    .describe("3-4 constraints/rules that govern the battleground."),
  initial_user_health: z.number().describe("Int (50-100). Higher if user has strong profile for the topic."),
  initial_opponent_health: z
    .number()
    .describe("Int (60-100). Scales with difficulty: easy=60-70, medium=75-85, hard=90-100."),
});

export const tacticsOutput = z.object({
  reasoning: z.string().describe("Detailed tactical reasoning for this choice."),
  target_weakness: z.string().describe("Which specific user weakness this tactic exploits."),
  expected_user_response_type: z.string().describe("What kind of response you anticipate from the user."),
  updated_learning_log: z.string().describe("Updated observations about user patterns and tendencies."),
  decision: z.string().describe(`Your chosen tactical maneuver this round. One of: full_assault, flanking_manuever,
ambush, fortify_defense, electronic_warfare, psychological_ops, resource_denial,
deception, retreat_regroup, counter_intelligence.`),
});

export const challengeOutput = z.object({
  mission_briefing: z.string().describe("Narrative setup (2-3 sentences) for this encounter."),
  tactical_situation: z.string().describe("Description of the immediate tactical situation on the ground."),
  specific_challenge: z.string().describe("What the user must accomplish this round."),
  main_question: z.string().describe("The primary problem/decision the user must solve."),
  constraints: z.array(z.string()).describe("2-3 operational limits (time, resources, rules)."),
  reference_material: textMap.describe(`Intelligence artifacts the user must analyze. Dict of {Title: Content}.
Vary these each round. Examples: satellite_imagery, intercepted_comms,
terrain_map, enemy_order_of_battle, system_logs, field_report.`),
  environment_change: z
    .string()
    .describe("Any change to battlefield conditions this round, or 'No significant changes.'"),
});

export const evaluatorOutput = z.object({
  feedback: z.string().describe("Detailed tactical critique (2-3 sentences)."),
  narrative_consequence: z.string().describe("Story result of this action (2-3 sentences)."),
  battlefield_shift: z.string().describe("How the tactical situation changes after this round."),
  termination_reason: z.string().describe("Why it ended, or empty string if continuing."),
  score: z.number().describe("0.0 to 1.0 — overall tactical effectiveness."),
  health_impact_user: z.number().describe("Change in user health (-50 to +10). Negative = damage taken."),
  health_impact_opponent: z.number().describe("Change in opponent health (-30 to 0). Negative = damage dealt."),
  resource_impact: z
    .record(z.string(), z.number())
    .describe("Changes to user's resources. Dict of {resource_name: change_amount}. Empty dict {} if no resource changes this round."),
  is_terminated: z.boolean().describe("Should simulation end? (catastrophic failure or critical success)"),
});
