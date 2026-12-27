// src/features/practice/debate/lib/schemas.ts
/**
 * Output schemas for the debate model steps. Property order is the order the model writes the
 * fields: text and reasoning first, then labels and scores (see the orderRule in generate.ts).
 * Field guidance from the Python OutputField descriptions is kept in .describe().
 */
import { z } from "zod";
import { debateSides, rhetoricalStances } from "../types";

export const personaOutput = z.object({
  persona_name: z.string().describe("A creative name for this specific persona."),
  system_prompt: z
    .string()
    .describe("The complete, formatted System Prompt defining the persona's voice, rules, and behavior."),
  strategic_priorities: z.array(z.string()).describe("The core logic the persona follows to 'win' a debate."),
  core_values: z.array(z.string()).describe("The fundamental beliefs this persona will never compromise on."),
  linguistic_quirks: z
    .array(z.string())
    .describe("Specific ways of speaking (e.g., uses Latin phrases, extremely formal)."),
  // The model sometimes writes a stance outside the list (for example "balanced"). Fall back to
  // "moderate" instead of failing the whole persona. The user can change it in the persona card.
  overall_stance: z
    .enum(rhetoricalStances)
    .catch("moderate")
    .describe("The overarching rhetorical stance this persona will default to. Use exactly one of the listed values."),
});

/**
 * One debate turn. Notes come first (one sentence each), then the statement itself, then the
 * closing question. Only spoken_argument is shown in the chat.
 */
export const turnOutput = z.object({
  opponent_analysis: z
    .string()
    .describe("One sentence on the opponent's last point and where it is weak."),
  core_claim: z.string().describe("The single claim this turn makes, in one sentence."),
  spoken_argument: z
    .string()
    .describe("The statement to read out, written entirely in the persona's voice. Follow the requested length."),
  closing_question: z
    .string()
    .describe("One sharp question for the opponent that presses the advantage."),
});

const argumentPoint = z.object({
  side: z.enum(debateSides).describe("'pro' or 'con' for the side this point belongs to."),
  claim: z.string().describe("The claim itself."),
});

export const judgeOutput = z.object({
  strongest_argument: argumentPoint.describe("{'side': 'pro'/'con', 'claim': '...'} identifying the best point made."),
  weakest_argument: argumentPoint.describe("{'side': 'pro'/'con', 'claim': '...'} identifying the most flawed point."),
  reasoning: z.string().describe("Why this side won, in 2 to 4 short sentences. Call the sides For and Against."),
  judge_comments: z
    .string()
    .describe(
      "Markdown with exactly two sections, '## For: do this next time' and '## Against: do this next time', each with 2 or 3 short, concrete bullets.",
    ),
  winner: z.enum(["pro", "con", "tie"]).describe("The final verdict."),
  pro_score: z.number().describe("Score from 0-10 for the Pro side."),
  con_score: z.number().describe("Score from 0-10 for the Con side."),
});
