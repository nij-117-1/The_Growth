// src/features/practice/testing-portal/actions/solveMcq.ts
/**
 * Server Action: works out the correct option of an MCQ with the signed-in user's AI model.
 * An optional screenshot of the question can be attached.
 */
"use server";

import {
  McqSolverResponseSchema,
  SolverFormSchema,
  optionLetters,
  type McqSolverResponse,
  type SolverFormValues,
} from "../types";
import { safeParse } from "@/lib/validate";
import { SOLVER_INSTRUCTIONS, SOLVER_ORDER_RULE, generateStructured, solverOutput } from "../lib/generation";
import { readImageInput } from "../lib/image";

export async function solveMcqAction(input: SolverFormValues, image?: File | null): Promise<McqSolverResponse> {
  const form = safeParse(SolverFormSchema, input, "Invalid MCQ solver request");
  const letters = optionLetters(form.option_count);
  const attached = await readImageInput(image);

  const data = await generateStructured({
    instructions: SOLVER_INSTRUCTIONS,
    sections: [
      { label: "Question", value: form.question },
      { label: "Context", value: form.context },
      ...letters.map((letter) => ({ label: `Option ${letter}`, value: form.options[letter] })),
    ],
    images: attached ? [attached] : undefined,
    schema: solverOutput(letters),
    orderRule: SOLVER_ORDER_RULE,
    toolName: "return_mcq_answer",
    toolDescription: "Return the reasoning first, then the single correct option.",
  });

  return safeParse(
    McqSolverResponseSchema,
    { ...data, status: "success", user_choice: form.user_choice },
    "Invalid MCQ solver response",
  );
}
