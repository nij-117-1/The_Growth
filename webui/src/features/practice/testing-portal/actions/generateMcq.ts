// src/features/practice/testing-portal/actions/generateMcq.ts
/**
 * Server Action: generates multiple choice questions with the signed-in user's AI model, and saves the
 * set on the server with its answer key. A test gets its clock here, so the server start time is the
 * one that counts. A subskill test is refused when the gate in GAME_RULES.md is not met.
 */
"use server";

import { z } from "zod";
import { McqFormSchema, McqResponseSchema, DIFFICULTY_WORDS, type McqItem, type McqResponse } from "../types";
import { safeParse } from "@/lib/validate";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { recentPastQuestions } from "../lib/pastQuestions";
import { shuffleOptions } from "../lib/shuffle";
import {
  MCQ_INSTRUCTIONS,
  generateStructured,
  mcqOutput,
  pastQuestionsSection,
} from "../lib/generation";
import { readSkillContext } from "@/features/system/subskills/lib/store";
import { testGate } from "@/features/system/test-mode/lib/gate";
import { createSet, extendSet, readSet, type StoredQuestion } from "@/features/system/test-mode/lib/sets-store";
import { deadlineMs, timeLimitSeconds } from "@/features/system/test-mode/lib/time";
import type { Difficulty } from "@/features/activity-log/types";
import type { Stage } from "@/features/system/subskills/lib/stage";

/**
 * `extendSetId` adds questions to an open practice set ("Generate more"). The answer key and hints
 * of the questions already there stay as they were.
 */
export async function generateMcqAction(
  input: z.input<typeof McqFormSchema>,
  options?: { extendSetId?: string },
): Promise<ActionResult<McqResponse>> {
  return safeAction(async () => {
    const form = safeParse(McqFormSchema, input, "Invalid MCQ request");
    const { username } = await validateIdentity();
    const difficulty = form.difficulty as Difficulty;

    // The subskill (if any) must be this user's, and a test must pass the gate.
    let skill: { id: string; subId: string | null } | null = null;
    let stage: Stage | null = null;
    if (form.skill_id) {
      const ctx = await readSkillContext(username, form.skill_id);
      skill = { id: form.skill_id, subId: null };
      if (form.subskill_id) {
        const item = ctx.items.find((s) => s.id === form.subskill_id && !s.archived);
        if (!item) throw new UserFacingError("Subskill not found.");
        skill.subId = item.id;
        stage = item.stage;
        if (form.mode === "test") {
          const gate = testGate(item.history);
          if (!gate.allowed) throw new UserFacingError(gate.reason ?? "Do one practice first.");
        }
      }
    }

    if (options?.extendSetId) {
      const existing = await readSet(username, options.extendSetId);
      if (!existing || existing.status !== "open" || existing.mode !== "practice") {
        throw new UserFacingError("This set can no longer be extended. Generate a new set.");
      }
    }

    const past = recentPastQuestions(form.past_questions);
    const data = await generateStructured({
      instructions: MCQ_INSTRUCTIONS,
      sections: [
        // Shown to the model only, never to the user.
        { label: "Entry ID (reference only, do not repeat in output)", value: globalThis.crypto.randomUUID() },
        { label: "Topic", value: form.topic },
        { label: "Number of questions", value: String(form.num_questions) },
        { label: "Question type", value: form.question_type },
        { label: "Difficulty level", value: DIFFICULTY_WORDS[difficulty - 1] },
        { label: "Context setting", value: form.context_setting },
        { label: "Past questions to avoid", value: pastQuestionsSection(past) },
        { label: "Custom instructions", value: form.custom_instructions },
      ],
      schema: mcqOutput(form.num_questions),
      toolName: "return_mcq_questions",
      toolDescription: "Return the multiple choice questions with their options, the correct letter, an explanation and a hint.",
    });

    const fresh: StoredQuestion[] = data.questions.map((question) => shuffleOptions(question));
    const now = Date.now();
    const serverNow = new Date(now).toISOString();

    if (options?.extendSetId) {
      const full = await extendSet(username, options.extendSetId, fresh);
      if (!full) throw new UserFacingError("This set can no longer be extended. Generate a new set.");
      return toResponse(full, serverNow);
    }

    const extraPercent = form.mode === "test" ? form.extra_time : 0;
    const limit = form.mode === "test" ? timeLimitSeconds(difficulty, fresh.length, extraPercent) : null;
    const startedAt = form.mode === "test" ? serverNow : null;
    const deadline = form.mode === "test" ? new Date(deadlineMs(now, limit ?? 0)).toISOString() : null;
    const saved = await createSet(username, {
      mode: form.mode,
      difficulty,
      extraPercent,
      startedAt,
      deadline,
      timeLimitSeconds: limit,
      skill,
      stage,
      questions: fresh,
    });
    return toResponse(saved, serverNow);
  });
}

function toResponse(set: Awaited<ReturnType<typeof createSet>>, serverNow: string) {
  const questions: McqItem[] = set.questions.map((q) => ({ ...q }));
  return safeParse(
    McqResponseSchema,
    {
      questions,
      status: "success",
      setId: set.id,
      mode: set.mode,
      difficulty: set.difficulty,
      startedAt: set.startedAt,
      deadline: set.deadline,
      timeLimitSeconds: set.timeLimitSeconds,
      serverNow,
      skill: set.skill,
      finished: null,
    },
    "Invalid MCQ response",
  );
}
