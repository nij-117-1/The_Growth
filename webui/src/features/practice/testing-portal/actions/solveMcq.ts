// src/features/practice/testing-portal/actions/solveMcq.ts
/**
 * Server Action: works out the correct option of an MCQ with the signed-in user's AI model.
 */
"use server";

import {
  McqSolverResponseSchema,
  SolverFormSchema,
  type McqSolverResponse,
  type SolverFormValues,
} from "../types";
import { safeParse } from "@/lib/validate";
import { SOLVER_INSTRUCTIONS, SOLVER_ORDER_RULE, generateStructured, solverOutput } from "../lib/generation";

export async function solveMcqAction(input: SolverFormValues): Promise<McqSolverResponse> {
  const form = safeParse(SolverFormSchema, input, "Invalid MCQ solver request");

  const data = await generateStructured({
    instructions: SOLVER_INSTRUCTIONS,
    sections: [
      { label: "Question", value: form.question },
      { label: "Context", value: form.context },
      { label: "Option A", value: form.options.A },
      { label: "Option B", value: form.options.B },
      { label: "Option C", value: form.options.C },
      { label: "Option D", value: form.options.D },
    ],
    schema: solverOutput,
    orderRule: SOLVER_ORDER_RULE,
    toolName: "return_mcq_answer",
    toolDescription: "Return the reasoning first, then the single correct option.",
  });

  return safeParse(McqSolverResponseSchema, { ...data, status: "success" }, "Invalid MCQ solver response");
}
