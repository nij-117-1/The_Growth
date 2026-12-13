// src/features/practice/testing-portal/lib/generation.ts
/**
 * Server-only LLM generation for the Testing Portal. Replaces the Python learning
 * service. Each generator follows the llm-tool-response pattern from ai/lib/structured:
 * one forced tool call, reasoning written before the verdict, zod validation, and one retry.
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type OrderRule } from "@/features/ai/lib/structured";

const TEMPERATURE = 0.4;

/** Runs one generation and returns its data, or throws a readable error for the form to show. */
export async function generateStructured<S extends z.ZodType>(options: {
  instructions: string;
  sections: { label: string; value: string | undefined | null }[];
  schema: S;
  toolName: string;
  toolDescription: string;
  orderRule?: OrderRule;
}): Promise<z.output<S>> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({ client, modelName, temperature: TEMPERATURE, ...options });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

const option = z.string().min(1).max(500);

/** Exactly `count` MCQs, each with options A-D and one correct letter. */
export function mcqOutput(count: number) {
  return z.object({
    questions: z
      .array(
        z.object({
          question_text: z.string().min(5),
          options: z.object({ A: option, B: option, C: option, D: option }),
          correct_answer: z.enum(["A", "B", "C", "D"]),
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
});

/** Reasoning is written first. The chosen option comes last, so it cannot be picked before the reasoning. */
export const solverOutput = z.object({
  reasoning: z.string().min(40).max(2000),
  correct_option: z.enum(["A", "B", "C", "D"]),
});

export const SOLVER_ORDER_RULE: OrderRule = { reasoning: ["reasoning"], numeric: ["correct_option"] };

export const MCQ_INSTRUCTIONS = `You write multiple choice exam questions for the topic and context in the request.
- Write exactly the number of questions requested in "Number of questions".
- Each question has four options labelled A, B, C, and D. Exactly one is correct. Make the wrong options plausible.
- Set the difficulty to "Difficulty level" and the style to "Question type".
- Write for the "Context setting" (for example, an interview or a course).
- Do not repeat or closely paraphrase the questions in "Past questions to avoid".
- Follow "Custom instructions" where they do not conflict with the rules above.`;

export const THEORETICAL_INSTRUCTIONS = `You write open-ended theoretical and scenario-based questions for the request.
- Write exactly the number of questions requested in "Number of questions".
- Each question asks for reasoning, design, or explanation, not a single fact.
- For each question give the focus area and the evaluation criteria a strong answer must meet.
- Use "Source context" as material to base the questions on, if it is provided.
- Match "Difficulty level", "Question type", and "Context setting".
- Do not repeat or closely paraphrase the questions in "Past questions to avoid".
- Follow "Custom instructions" where they do not conflict with the rules above.`;

export const ANSWER_INSTRUCTIONS = `You are a subject matter expert. Answer the question in the request.
- Shape the answer to the "Response format": bullet points, a paragraph, step by step, or a technical whitepaper.
- Pitch it to the "Difficulty" and the "Context".
- List the main concepts the answer covers in "key_concepts_covered".
- Follow "Custom instructions" where they do not conflict with the rules above.`;

export const SOLVER_INSTRUCTIONS = `You solve a multiple choice question.
- Read the question, the context, and every option before you decide.
- Write your reasoning first: why each option is right or wrong, citing the question's facts.
- Then choose the single correct option (A, B, C, or D). Choose it only after the reasoning.`;

/** Turns a list of past questions into a labelled, numbered section value. */
export function pastQuestionsSection(list: string[]): string | undefined {
  if (list.length === 0) return undefined;
  return list.map((question, index) => `${index + 1}. ${question}`).join("\n");
}
