/**
 * Server Actions for the Maths Coach. The owner comes from validateIdentity(). The model writes a
 * concept; checkConcept() decides whether it may be saved, and a saved concept is checked again.
 */
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { UserFacingError } from "@/lib/action-result";
import { logPractice } from "@/features/gym/practice/lib/store";
import { recordSession } from "@/features/gym/progress/lib/store";
import { BUILTIN_CONCEPTS } from "./lib/builtin";
import { checkConcept, ConceptSchema, LEVEL_COUNT, StoredConceptSchema, type Concept } from "./lib/concept";
import { COACH_INSTRUCTIONS } from "./lib/prompts";
import { applyResults, type CoachProgress } from "./lib/progress";
import { MAX_SAVED_CONCEPTS, readCoach, updateCoach, type CoachData } from "./lib/store";
import { ROUND_LENGTH } from "./lib/round";

const TOPIC_MAX = 200;
const GENERIC_ERROR = "The coach could not finish. Try again, or check your model in Settings > AI.";

export type ActionOutcome<T> = { ok: true; data: T } | { ok: false; error: string };

function fail(error: unknown): { ok: false; error: string } {
  if (error instanceof UserFacingError) return { ok: false, error: error.message };
  console.error("[coach] action failed", error);
  return { ok: false, error: GENERIC_ERROR };
}

/** Lesson and rules for one topic, from the model. Not saved yet: the person reviews it first. */
export async function draftConceptAction(topic: string): Promise<ActionOutcome<Concept>> {
  try {
    await validateIdentity();
    const request = topic.trim();
    if (request.length < 3 || request.length > TOPIC_MAX) {
      return { ok: false, error: `Name the concept in 3 to ${TOPIC_MAX} characters, for example "squares near 100".` };
    }
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: COACH_INSTRUCTIONS,
      sections: [{ label: "Concept to teach", value: request }],
      schema: ConceptSchema,
      toolName: "submit_concept",
      toolDescription: "Return the lesson, the worked example, the common mistakes and three levels of checkable practice rules.",
      temperature: 0.3,
      maxTokens: 3000,
    });
    if (!result.ok) return { ok: false, error: result.error };

    const reason = checkConcept(result.data);
    if (reason) {
      return { ok: false, error: `The coach's practice rules did not pass the checks (${reason}). Try a narrower concept.` };
    }
    const id = `u-${crypto.randomUUID().slice(0, 8)}`;
    return { ok: true, data: { ...result.data, id } };
  } catch (error) {
    return fail(error);
  }
}

/** Saves a reviewed concept to this person's library. The rules are checked again here. */
export async function saveConceptAction(input: unknown): Promise<ActionOutcome<CoachData>> {
  try {
    const { username } = await validateIdentity();
    const parsed = StoredConceptSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "That lesson is not complete. Create it again." };
    const concept = parsed.data;
    if (!concept.id.startsWith("u-")) return { ok: false, error: "Only lessons made by the coach can be saved." };
    const reason = checkConcept(concept);
    if (reason) return { ok: false, error: `Not saved. The practice rules did not pass the checks (${reason}).` };

    const data = await updateCoach(username, (current) => {
      if (current.concepts.some((c) => c.id === concept.id) || BUILTIN_CONCEPTS.some((c) => c.id === concept.id)) return current;
      if (current.concepts.length >= MAX_SAVED_CONCEPTS) throw new UserFacingError(`You can keep up to ${MAX_SAVED_CONCEPTS} lessons. Delete one first.`);
      return { ...current, concepts: [...current.concepts, concept] };
    });
    revalidatePath("/think/coach");
    return { ok: true, data };
  } catch (error) {
    return fail(error);
  }
}

/** Removes a lesson the person saved, and its progress. Built-in lessons cannot be removed. */
export async function deleteConceptAction(id: string): Promise<ActionOutcome<CoachData>> {
  try {
    const { username } = await validateIdentity();
    if (!/^u-[a-f0-9]{8}$/.test(id)) return { ok: false, error: "Only saved lessons can be deleted." };
    const data = await updateCoach(username, (current) => {
      const { [id]: _removed, ...rest } = current.progress;
      return { concepts: current.concepts.filter((c) => c.id !== id), progress: rest as CoachProgress };
    });
    revalidatePath("/think/coach");
    return { ok: true, data };
  } catch (error) {
    return fail(error);
  }
}

const roundSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{8,64}$/),
  mode: z.enum(["train", "test", "smart"]),
  results: z
    .array(
      z.object({
        conceptId: z.string().regex(/^[a-z0-9-]{4,40}$/),
        level: z.number().int().min(1).max(LEVEL_COUNT),
        correct: z.boolean(),
        ms: z.number().min(0).max(600_000).nullable(),
        /** False for hinted practice: it is logged, but does not move a level. */
        counted: z.boolean(),
      }),
    )
    .min(1)
    .max(ROUND_LENGTH.smart),
});

/** Saves the counted answers of a finished round, updates levels, and logs the practice. */
export async function saveCoachRoundAction(input: unknown): Promise<ActionOutcome<CoachData>> {
  try {
    const { username } = await validateIdentity();
    const { id, mode, results } = roundSchema.parse(input);
    const current = await readCoach(username);
    const known = new Set([...BUILTIN_CONCEPTS.map((c) => c.id), ...current.concepts.map((c) => c.id)]);
    if (results.some((r) => !known.has(r.conceptId))) return { ok: false, error: "A lesson in this round is no longer in your library." };

    const data = await updateCoach(username, (cur) => ({ ...cur, progress: applyResults(cur.progress, results.filter((r) => r.counted)) }));
    const correct = results.filter((r) => r.correct).length;
    const title = mode === "smart" ? "Smart test" : mode === "test" ? "Test" : "Train";
    await logPractice(username, { kind: "think", activity: `coach:${mode}`, correct, total: results.length, ms: null }).catch((error) =>
      console.error("[coach] could not write the practice log", error),
    );
    await recordSession(username, {
      key: `gym:coach:${id}`,
      result: { area: "maths", activity: `Maths Coach: ${title}`, correct, total: results.length },
      log: { area: "mind", label: `Maths Coach: ${title}`, proof: "measured", correct, total: results.length },
    });
    revalidatePath("/think/coach");
    return { ok: true, data };
  } catch (error) {
    return fail(error);
  }
}
