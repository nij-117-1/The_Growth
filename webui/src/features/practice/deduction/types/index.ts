/** Schemas and types for Case File, the deduction trainer. */
import { z } from "zod";

export const VERDICTS = ["Proven", "Likely", "Not shown"] as const;
export type Verdict = (typeof VERDICTS)[number];

export const THEMES = ["Everyday life", "Workplace", "Mystery"] as const;
export const LEVELS = ["Easy", "Medium", "Hard"] as const;

export const caseRequestSchema = z.object({ theme: z.enum(THEMES), level: z.enum(LEVELS) });
export type CaseRequest = z.infer<typeof caseRequestSchema>;

/** Model output. Key order matters: the story and each reason are written before any scrap number. */
export const caseOutputSchema = z.object({
  hidden_story: z.string().describe("The true facts behind the case. Never shown to the learner."),
  title: z.string().min(1),
  scraps: z.array(z.object({ source: z.string().min(1), text: z.string().min(1) })).min(6).max(16),
  claims: z
    .array(
      z.object({
        claim: z.string().min(1),
        why: z.string().min(1),
        verdict: z.enum(VERDICTS),
        proof: z.array(z.number().int()).describe("Scrap numbers, starting at 1. Empty for Not shown."),
      }),
    )
    .min(4)
    .max(8),
});
export type CaseOutput = z.infer<typeof caseOutputSchema>;

export const solverOutputSchema = z.object({
  answers: z.array(z.object({ reasoning: z.string(), verdict: z.enum(VERDICTS) })),
});

export interface Claim {
  claim: string;
  why: string;
  verdict: Verdict;
  /** Indexes into scraps, starting at 0. */
  proof: number[];
}

export interface DeductionCase {
  title: string;
  scraps: { source: string; text: string }[];
  claims: Claim[];
}
