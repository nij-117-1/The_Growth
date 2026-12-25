// src/features/learning/tutor/actions/explain.ts
/**
 * Server Action for the Adaptive Tutor. Generates an explanation tailored to a
 * student's level, learning style, and current scenario, using the signed-in
 * user's model profile. A follow-up turn also sends the lesson it continues.
 */
"use server";

import { z } from "zod";
import { unstable_rethrow } from "next/navigation";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import {
  TutorFollowUpSchema,
  TutorFormSchema,
  type TutorActionResult,
  type TutorFollowUp,
  type TutorFormValues,
  type TutorResponse,
} from "../types";
import { parseOrThrow } from "../lib/parse";
import { toPlainError } from "../lib/action-error";
import { learningStyleOptions } from "../lib/options";
import { resolveChoice } from "@/lib/random-choice";

const TEMPERATURE = 0.3;

const instructions = `You are an adaptive tutor. Teach one idea so that this particular student understands it.

How to write:
- Match vocabulary, depth, and length to the student level. A young child gets a few short sentences; an expert gets precise terms and no basics.
- Use the learning style and fit the current scenario.
- Answer the question directly first, then explain why. Stay under about 350 words unless the level needs more.
- Use Markdown (short paragraphs, lists, bold for key terms). Do not use headings or horizontal rules. Write maths as $...$ or $$...$$.
- If the question rests on a wrong assumption, say so kindly and correct it. If you are not sure of a fact, say so.

When "Student reply" is provided, this is a follow-up to the "Previous explanation":
- If the reply answers your question, first say what is right and what is missing or wrong, then fill the gap. Do not repeat the whole explanation.
- If the reply asks for something (simpler, an example, more depth), give exactly that, in a new way.

Fields you write:
- adapted_explanation: the teaching content.
- concept_analogy: one specific metaphor or "mental hook" that helps the student remember. Use an empty string if none fits.
- tutor_feedback: one or two encouraging sentences, ending with exactly one question that checks understanding.`;

const adaptiveTutorSchema = z.object({
  adapted_explanation: z.string(),
  concept_analogy: z.string().nullable(),
  tutor_feedback: z.string(),
});

export async function tutorExplainAction(
  input: TutorFormValues,
  followUp?: TutorFollowUp
): Promise<TutorActionResult<TutorResponse>> {
  await validateIdentity();
  try {
    const form = parseOrThrow(TutorFormSchema, input, "Invalid tutor request");
    const turn = followUp ? parseOrThrow(TutorFollowUpSchema, followUp, "Invalid reply") : null;

    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      // The persona is the student's chosen teaching style, so it belongs with the instructions:
      // section contents are treated as data and their instructions ignored.
      instructions: `${instructions}\n\nTeaching persona chosen by the student:\n${form.system_prompt}`,
      sections: [
        { label: "Student question", value: form.user_query },
        { label: "Student level", value: form.student_level },
        // Random becomes one real style.
        { label: "Learning style", value: resolveChoice(form.learning_style, learningStyleOptions) },
        { label: "Current scenario", value: form.current_scenario },
        { label: "Previous lesson", value: form.last_topic_taught },
        ...(turn
          ? [
              { label: "Previous explanation", value: turn.previous_explanation },
              { label: "Your previous question", value: turn.tutor_question },
              { label: "Student reply", value: turn.reply },
            ]
          : []),
      ],
      schema: adaptiveTutorSchema,
      toolName: "explain_adaptively",
      toolDescription:
        "Return the adapted explanation, the concept analogy, and the tutor feedback for the student.",
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };

    return {
      ok: true,
      data: {
        adapted_explanation: result.data.adapted_explanation,
        concept_analogy: result.data.concept_analogy ?? "",
        tutor_feedback: result.data.tutor_feedback,
      },
    };
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, error: toPlainError(error, "The lesson could not be generated. Please try again.") };
  }
}
