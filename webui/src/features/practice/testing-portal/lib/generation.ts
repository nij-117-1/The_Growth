// src/features/practice/testing-portal/lib/generation.ts
/**
 * Server-only LLM generation for the Testing Portal. Replaces the Python learning
 * service. Each generator follows the llm-tool-response pattern from ai/lib/structured:
 * one forced tool call, reasoning written before the verdict, zod validation, and one retry.
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import type { ModelTier } from "@/features/ai/types";
import { runStructured, type OrderRule } from "@/features/ai/lib/structured";
import { UserFacingError } from "@/lib/action-result";

const TEMPERATURE = 0.4;

/** Runs one generation and returns its data, or throws a readable error for the form to show. */
export async function generateStructured<S extends z.ZodType>(options: {
  instructions: string;
  sections: { label: string; value: string | undefined | null }[];
  images?: { mimeType: string; base64: string }[];
  schema: S;
  toolName: string;
  toolDescription: string;
  orderRule?: OrderRule;
  /** Which of the user's models to use. Defaults to complex. */
  tier?: ModelTier;
}): Promise<z.output<S>> {
  const { tier, ...request } = options;
  const { client, modelName } = await getLlmForCurrentUser({ tier });
  const result = await runStructured({ client, modelName, temperature: TEMPERATURE, ...request });
  if (!result.ok) throw new UserFacingError(result.error);
  return result.data;
}

const option = z.string().min(1).max(500);

/** Exactly `count` MCQs, each with options A-D, one correct letter and a short explanation. */
export function mcqOutput(count: number) {
  return z.object({
    questions: z
      .array(
        z.object({
          question_text: z.string().min(5),
          options: z.object({ A: option, B: option, C: option, D: option }),
          correct_answer: z.enum(["A", "B", "C", "D"]),
          explanation: z.string().min(10).max(600),
          hint: z.string().min(5).max(300),
        }),
      )
      .length(count),
  });
}

/** Exactly `count` open-ended questions with the focus and the criteria a good answer meets. */
export function theoreticalOutput(count: number) {
  return z.object({
    questions: z
      .array(
        z.object({
          question_text: z.string().min(10),
          focus_area: z.string().min(2).max(200),
          evaluation_criteria: z.string().min(10).max(1500),
        }),
      )
      .length(count),
  });
}

export const answerOutput = z.object({
  answer_text: z.string().min(40),
  key_concepts_covered: z.array(z.string().min(2)).min(1).max(12),
  follow_up_questions: z.array(z.string().min(5).max(300)).max(6).default([]),
});

/**
 * Reasoning is written first. The chosen option comes last, so it cannot be picked before the reasoning.
 * `letters` are the labels the question uses (for example A-D, or A-F).
 */
export function solverOutput(letters: readonly string[]) {
  return z.object({
    reasoning: z.string().min(40).max(3000),
    correct_option: z.enum(letters as [string, ...string[]]),
  });
}

export const SOLVER_ORDER_RULE: OrderRule = { reasoning: ["reasoning"], numeric: ["correct_option"] };

export const MCQ_INSTRUCTIONS = `You write multiple choice exam questions for the topic and context in the request.
- Write exactly the number of questions requested in "Number of questions".
- Each question has four options labelled A, B, C, and D. Exactly one is correct. Make the wrong options plausible.
- For each question write an "explanation": two or three sentences on why the correct option is right and why the most tempting wrong option is not. Do not refer to options by letter, because their order is changed afterwards. Do not use "all of the above" or "none of the above".
- For each question write a "hint": one short sentence that points at the idea needed, without giving the answer and without naming a letter or an option.
- Put code, commands and identifiers in \`backticks\`.
- Set the difficulty to "Difficulty level" and the style to "Question type".
- Write for the "Context setting" (for example, an interview or a course).
- Do not repeat or closely paraphrase the questions in "Past questions to avoid".
- Follow "Custom instructions" where they do not conflict with the rules above.`;

export const THEORETICAL_INSTRUCTIONS = `You write open-ended theoretical and scenario-based questions for the request.
- Write exactly the number of questions requested in "Number of questions".
- Each question asks for reasoning, design, or explanation, not a single fact.
- For each question give a short focus area, and the evaluation criteria a strong answer must meet as a Markdown bulleted list of three to six short points.
- Use "Source context" as material to base the questions on, if it is provided.
- Match "Difficulty level", "Question type", and "Context setting".
- Do not repeat or closely paraphrase the questions in "Past questions to avoid".
- Follow "Custom instructions" where they do not conflict with the rules above.`;

export const ANSWER_INSTRUCTIONS = `You are a subject matter expert. Answer the question in the request.
- Shape the answer to the "Response format": bullet points, a paragraph, step by step, or a technical whitepaper.
- Pitch it to the "Difficulty" and the "Context".
- Open with the direct answer in two or three sentences, before any heading, so it can be said aloud.
- For bullet points, step by step, and technical whitepaper: then split the rest into two to five "## " sections with short titles. Use numbered steps for step by step. Do not use "#" headings.
- For a paragraph: write plain paragraphs with no headings.
- In "follow_up_questions" give three questions an interviewer or teacher would likely ask next.
- List the main concepts the answer covers in "key_concepts_covered".
- Follow "Custom instructions" where they do not conflict with the rules above.`;

export const SOLVER_INSTRUCTIONS = `You solve a multiple choice question.
- Read the question, the context, and every option before you decide. If an image is attached, it shows the question, its options, or a diagram the question refers to. Use it.
- Write your reasoning first, as one Markdown string (not a JSON array) holding a list with one item per option: the bold letter, "right" or "wrong", and the reason in one or two sentences, citing the question's facts.
- Then choose the single correct option from the listed letters. Choose it only after the reasoning.
- If only an image is attached, read the question and its options from the image.`;

/** Turns a list of past questions into a labelled, numbered section value. */
export function pastQuestionsSection(list: string[]): string | undefined {
  if (list.length === 0) return undefined;
  return list.map((question, index) => `${index + 1}. ${question}`).join("\n");
}
