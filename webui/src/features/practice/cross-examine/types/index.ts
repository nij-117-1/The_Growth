/** Schemas and types for Cross-Examine, where one of three witnesses is lying. */
import { z } from "zod";

export const LEVELS = ["Easy", "Medium", "Hard"] as const;
export const SETTINGS = ["Office", "Hotel", "Spy mission"] as const;
export const SURENESS = ["Sure", "Fairly sure", "Guessing"] as const;
export const MAX_QUESTIONS = 6;
export const MAX_QUESTION_CHARS = 300;

export const caseRequestSchema = z.object({ setting: z.enum(SETTINGS), level: z.enum(LEVELS) });
export type CaseRequest = z.infer<typeof caseRequestSchema>;

const witnessSchema = z.object({
  name: z.string().min(1),
  role: z.string().min(1),
  statement: z.array(z.string().min(1)).min(3).max(5).describe("Short sentences this person states openly."),
  account: z.string().min(1).describe("Everything this person will claim if questioned. First person."),
});

/** Model output. Every text field is written before any number. */
export const draftSchema = z.object({
  truth: z.string().min(1),
  plan: z.object({
    lie: z.string().describe("The liar's one false sentence, and the one evidence item that directly contradicts it."),
    slip: z.string().describe("The honest witness's one wrong detail, and the evidence showing it is innocent."),
  }),
  title: z.string().min(1),
  incident: z.string().min(1),
  evidence: z.array(z.object({ source: z.string().min(1), text: z.string().min(1) })).min(4).max(7),
  witnesses: z.array(witnessSchema).length(3),
  lie_why: z.string().min(1).describe("Which evidence breaks the lie, how, and why this person lies."),
  mistake_why: z.string().min(1).describe("What the honest witness got wrong and why it is an innocent mistake."),
  cracking_question: z.string().min(1),
  liar: z.number().int().describe("Witness number, 1 to 3."),
  lie_sentence: z.number().int().describe("Sentence number in the liar's statement, from 1."),
  lie_evidence: z.number().int().describe("Evidence number that breaks the lie, from 1."),
  mistaken: z.number().int().describe("Witness number of the honest witness who is wrong. Not the liar."),
});
export type Draft = z.infer<typeof draftSchema>;

export const solutionSchema = z.object({
  reasoning: z.string(),
  sound: z.boolean().describe("False if, apart from the one lie and the one mistake, these could not all describe the same real events."),
  liar: z.number().int(),
  sentence: z.number().int(),
  evidence: z.number().int(),
});
export type Solution = z.infer<typeof solutionSchema>;

export const answerSchema = z.object({ answer: z.string().min(1).max(800) });

/** Indexes start at 0. */
export const pickSchema = z.object({
  liar: z.number().int().min(0).max(2),
  sentence: z.number().int().min(0),
  evidence: z.number().int().min(0),
});
export type Pick3 = z.infer<typeof pickSchema>;

export const exchangeSchema = z.object({
  witness: z.number().int().min(0).max(2),
  question: z.string().trim().min(1).max(MAX_QUESTION_CHARS),
  answer: z.string().max(800),
});
export type Exchange = z.infer<typeof exchangeSchema>;

/** The whole case, including the answer key. Only ever leaves the server encrypted. */
export interface SecretCase {
  truth: string;
  title: string;
  incident: string;
  evidence: Draft["evidence"];
  witnesses: Draft["witnesses"];
  key: Pick3;
  mistaken: number;
  lieWhy: string;
  mistakeWhy: string;
  crackingQuestion: string;
}

export interface PublicCase {
  title: string;
  incident: string;
  evidence: Draft["evidence"];
  witnesses: { name: string; role: string; statement: string[] }[];
}

export interface Reveal {
  truth: string;
  key: Pick3;
  mistaken: number;
  lieWhy: string;
  mistakeWhy: string;
  crackingQuestion: string;
}

/* "Be the liar": you hold the secret and an interrogator tries to catch your story out. */
export const MAX_STORY_CHARS = 800;
export const MAX_REPLY_CHARS = 400;
export const ANSWER_SECONDS = 90;

const exhibit = z.object({ source: z.string().min(1), text: z.string().min(1) });

export const coverDraftSchema = z.object({
  title: z.string().min(1),
  incident: z.string().min(1),
  secret: z.string().min(1).describe("What the player really did, addressed to them as 'you'."),
  shown: z.array(exhibit).min(2).max(4).describe("Evidence the player is allowed to see."),
  held: z.array(exhibit).min(1).max(2).describe("Evidence only the interrogator sees."),
});
export type CoverDraft = z.infer<typeof coverDraftSchema>;

export const questionSchema = z.object({ question: z.string().min(1).max(400) });

export const judgementSchema = z.object({
  reasoning: z.string(),
  admission: z.string().describe("The player's exact words admitting the act, or an empty string."),
  clashes: z
    .array(
      z.object({
        why: z.string().min(1),
        your_quote: z.string().describe("Copied exactly from the player's story or an answer."),
        other_quote: z.string().describe("Copied exactly from the evidence, or from another thing the player said."),
      }),
    )
    .max(4),
  advice: z.string().min(1),
});
export type Judgement = z.infer<typeof judgementSchema>;

export const replySchema = z.object({ question: z.string().max(400), answer: z.string().max(MAX_REPLY_CHARS) });
export type Reply = z.infer<typeof replySchema>;

export interface CoverCase {
  title: string;
  incident: string;
  secret: string;
  evidence: CoverDraft["shown"];
}

export interface Verdict {
  outcome: "caught" | "stonewalled" | "believed";
  admission: string;
  clashes: Judgement["clashes"];
  advice: string;
  held: CoverDraft["held"];
}
