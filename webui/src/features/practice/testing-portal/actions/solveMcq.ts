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
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { SOLVER_INSTRUCTIONS, SOLVER_ORDER_RULE, generateStructured, solverOutput } from "../lib/generation";
import { readImageInput } from "../lib/image";

export async function solveMcqAction(
  input: SolverFormValues,
  image?: File | null,
): Promise<ActionResult<McqSolverResponse>> {
  return safeAction(async () => {
    const form = safeParse(SolverFormSchema, input, "Invalid MCQ solver request");
    const attached = await readImageInput(image);
    if (form.has_image && !attached) {
      throw new UserFacingError("Attach the screenshot again, or type the question and options.");
    }
    // With a screenshot only, the letters come from the image, so allow every label.
    const typed = optionLetters(form.option_count).filter((letter) => form.options[letter].trim());
    const letters = typed.length >= 2 ? optionLetters(form.option_count) : optionLetters(6);

    const data = await generateStructured({
      instructions: SOLVER_INSTRUCTIONS,
      sections: [
        { label: "Question", value: form.question },
        { label: "Context", value: form.context },
        ...letters.map((letter) => ({ label: `Option ${letter}`, value: form.options[letter].trim() || undefined })),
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
  });
}
