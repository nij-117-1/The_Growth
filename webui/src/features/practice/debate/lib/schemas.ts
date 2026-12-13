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
  overall_stance: z
    .enum(rhetoricalStances)
    .describe("The overarching rhetorical stance this persona will default to."),
});

export const turnOutput = z.object({
  opponent_analysis: z
    .string()
    .describe("A brief, strategic analysis of the opponent's previous point and its weaknesses."),
  core_claim: z.string().describe("The core assertion or claim for this turn."),
  reasoning_and_evidence: z
    .string()
    .describe("The logical explanation and supporting evidence/data for the claim."),
  spoken_argument: z
    .string()
    .describe("The actual persuasive response, written entirely in the persona's voice and style."),
  rhetorical_devices: z
    .array(z.string())
    .describe("List of techniques used in the spoken argument (e.g., Ethos, Pathos, Logos, Reductio ad absurdum)."),
  closing_question: z
    .string()
    .describe("A piercing, strategic question aimed at the opponent to pivot or press the advantage."),
});

const argumentPoint = z.object({
  side: z.enum(debateSides).describe("'pro' or 'con' for the side this point belongs to."),
  claim: z.string().describe("The claim itself."),
});

export const judgeOutput = z.object({
  strongest_argument: argumentPoint.describe("{'side': 'pro'/'con', 'claim': '...'} identifying the best point made."),
  weakest_argument: argumentPoint.describe("{'side': 'pro'/'con', 'claim': '...'} identifying the most flawed point."),
  reasoning: z.string().describe("Clear, detailed explanation of the verdict."),
  judge_comments: z.string().describe("Constructive feedback and stylistic observations for both sides."),
  winner: z.enum(["pro", "con", "tie"]).describe("The final verdict."),
  pro_score: z.number().describe("Score from 0-10 for the Pro side."),
  con_score: z.number().describe("Score from 0-10 for the Con side."),
});
