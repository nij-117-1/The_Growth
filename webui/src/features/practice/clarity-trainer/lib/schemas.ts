// src/features/practice/clarity-trainer/lib/schemas.ts
/**
 * Output schemas for each clarity model step. Property order is the order the model writes the
 * fields: text and reasoning first, then counts, scores and labels (see the orderRule in generate.ts).
 * Field guidance from the Python OutputField descriptions is kept in .describe().
 */
import { z } from "zod";
import { clarityScores, scenarioDifficulties, verbosityLevels } from "../types";

export const scenarioOutput = z.object({
  scenario_title: z.string().describe("Short, punchy title for the scenario."),
  situation: z.string().describe("A vivid description of the situation (2-4 sentences). Set the scene."),
  characters: z
    .array(z.string())
    .describe("List of people involved and their roles (e.g., 'You (project lead)', 'Alex (skeptical stakeholder)')."),
  your_goal: z.string().describe("What the user needs to achieve in this conversation."),
  constraints: z
    .array(z.string())
    .describe("Specific challenges or rules (e.g., 'Must happen in under 60 seconds', 'Stakeholder is impatient')."),
  prompt_to_user: z
    .string()
    .describe("The question posed to the user. E.g., 'What do you say to open this conversation?'"),
  channel_used: z.string().describe("The channel the conversation happens in (e.g., 'video call')."),
  audience_used: z.string().describe("Who the user is speaking to (e.g., 'skeptical VP of Sales')."),
  tone_used: z.string().describe("The tone the user must strike (e.g., 'firm but respectful')."),
  difficulty_assigned: z.enum(scenarioDifficulties).describe("Actual difficulty of this scenario."),
  ideal_length_seconds: z
    .number()
    .describe("Estimated ideal response time in seconds. Use this to gauge conciseness."),
});

export const analyzerOutput = z.object({
  filler_words: z.array(z.string()).describe("Filler or weak words detected."),
  redundant_phrases: z.array(z.string()).describe("Repeated ideas or phrases."),
  core_message: z.string().describe("The single most important point in the response."),
  scenario_fit_note: z
    .string()
    .describe("One sentence on whether the response fits the scenario context."),
  word_count: z.number().describe("Total word count."),
  verbosity_level: z.enum(verbosityLevels).describe("How verbose the response is."),
  clarity_score: z.enum(clarityScores).describe("How clear and direct it is."),
  goal_achievement: z.number().describe("How well the response achieves the stated goal (0 to 1)."),
  tone_appropriateness: z.number().describe("How appropriate the tone is for the scenario (0 to 1)."),
});

export const criticOutput = z.object({
  what_worked: z.array(z.string()).describe("Up to 3 things done well."),
  what_to_cut: z.array(z.string()).describe("Specific phrases or patterns to remove next time."),
  what_to_add: z.array(z.string()).describe("Up to 2 missing elements that would make this stronger."),
  rewrite_suggestion: z.string().describe("One sentence showing exactly how to make it punchier."),
  one_principle: z.string().describe("A single principle to remember for this type of situation."),
  coach_message: z.string().describe("Direct, encouraging coach feedback (2-4 sentences)."),
  quality_score: z.number().describe("Overall quality score (1-10)."),
});

export const rewriterOutput = z.object({
  rewritten_response: z.string().describe("The improved, concise version."),
  why_better: z.array(z.string()).describe("2-3 reasons why this version is more effective."),
  original_words: z.number().describe("Word count of original."),
  new_words: z.number().describe("Word count of rewrite."),
  percent_cut: z.number().describe("Percentage of words removed."),
});

export const idealOutput = z.object({
  ideal_opening: z.string().describe("The perfect first sentence/line."),
  ideal_full_response: z
    .string()
    .describe("The full ideal response (what would actually be said)."),
  why_ideal: z.array(z.string()).describe("3 reasons this response is ideal."),
  word_count: z.number().describe("Word count of the ideal response."),
  estimated_seconds: z.number().describe("How long this takes to speak (seconds)."),
});
