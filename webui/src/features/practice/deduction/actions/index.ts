/** Server Action for Case File. A second model call checks the answer key before the learner sees it. */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { agreedClaims, MIN_CLAIMS, toCase } from "../lib/grade";
import { SOLVER_INSTRUCTIONS, WRITER_INSTRUCTIONS } from "../lib/prompts";
import { caseOutputSchema, caseRequestSchema, solverOutputSchema, type CaseRequest, type DeductionCase } from "../types";

const WRITER_TEMPERATURE = 0.9;
const SOLVER_TEMPERATURE = 0;

export async function newCaseAction(input: CaseRequest): Promise<ActionResult<DeductionCase>> {
  return safeAction(async () => {
    const parsed = caseRequestSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("Choose a theme and a level.");
    const { client, modelName } = await getLlmForCurrentUser();

    const written = await runStructured({
      client,
      modelName,
      instructions: WRITER_INSTRUCTIONS,
      sections: [
        { label: "Theme", value: parsed.data.theme },
        { label: "Level", value: parsed.data.level },
        { label: "Variety seed", value: globalThis.crypto.randomUUID() },
      ],
      schema: caseOutputSchema,
      toolName: "return_case",
      toolDescription: "Return the case: hidden story, scraps, and claims with their answer key.",
      orderRule: { reasoning: ["hidden_story", "why"], numeric: ["proof"] },
      temperature: WRITER_TEMPERATURE,
    });
    if (!written.ok) throw new UserFacingError(written.error);
    const draft = toCase(written.data);

    const solved = await runStructured({
      client,
      modelName,
      instructions: SOLVER_INSTRUCTIONS,
      sections: [
        { label: "Scraps", value: draft.scraps.map((s, i) => `${i + 1}. ${s.source}: ${s.text}`).join("\n") },
        { label: "Claims", value: draft.claims.map((c, i) => `${i + 1}. ${c.claim}`).join("\n") },
      ],
      schema: solverOutputSchema,
      toolName: "return_answers",
      toolDescription: "Return one verdict per claim, in order.",
      temperature: SOLVER_TEMPERATURE,
    });
    if (!solved.ok) throw new UserFacingError(solved.error);

    const claims = agreedClaims(draft.claims, solved.data.answers);
    if (claims.length < MIN_CLAIMS) throw new UserFacingError("That case did not pass the fairness check. Try again.");
    return { ...draft, claims };
  });
}
