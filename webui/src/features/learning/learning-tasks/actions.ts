// src/features/learning/learning-tasks/actions.ts
/**
 * Server Actions for Learning Tasks. The model is called here with the signed-in
 * user's own AI settings; no key reaches the browser. The list and the generate
 * draft are stored per user on the server.
 */
"use server";

import { z } from "zod";
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { appendTasks, describeAppend, listHistory } from "./lib/learning-tasks";
import { normalizeGuideTasks } from "./lib/normalize";
import { taskGuideInstructions, taskGuideOrder, taskGuideSchema } from "./lib/schema";
import { readGenerateDraft, readTaskList, updateTaskList, writeGenerateDraft, writeTaskList } from "./lib/store";
import { variationSeed } from "./lib/text";
import { clampCount, optionalLines, optionalText, requireOption, requireText } from "./lib/validate";
import { CURRENT_LEVELS } from "./lib/options";
import type { ActionResult, AppendResult, GenerateDraft, GuideTask, GuideTaskResult, LearningTask, TaskFormValues } from "./types";

const TEMPERATURE = 0.7;
const MAX_TASKS = 10;
const HISTORY_LIMIT = 2000;
const NO_SUBJECT_ERROR = "Choose a master subject first from the Learning page.";

const FormSchema = z.object({
  subject: z.string(),
  goal: z.string(),
  currentLevel: z.string(),
  count: z.number(),
  instructions: z.string(),
});

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
}

export async function loadLearningTaskList(): Promise<ActionResult<LearningTask[]>> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    return { ok: true, data: await readTaskList(identity.username, scope) };
  } catch (error) {
    return failure(error);
  }
}

/**
 * Saves the active subject's list after a tick or a delete. `subjectId` is the subject the list was
 * loaded for. If the learner has switched subjects since, the save is refused so a stale list
 * cannot overwrite the new subject's tasks.
 */
export async function saveLearningTaskList(tasks: LearningTask[], subjectId: string): Promise<ActionResult> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    if (!scope.activeId) return { ok: false, error: NO_SUBJECT_ERROR };
    if (scope.activeId !== subjectId) return { ok: false, error: "Your master subject changed. Reload the page and try again." };
    await writeTaskList(identity.username, tasks, scope);
    return { ok: true, data: undefined };
  } catch (error) {
    return failure(error);
  }
}

export async function loadLearningTaskDraft(): Promise<ActionResult<GenerateDraft>> {
  try {
    const identity = await getCurrentIdentity();
    return { ok: true, data: await readGenerateDraft(identity.username, await getMasterSubjectScope(identity.username)) };
  } catch (error) {
    return failure(error);
  }
}

export async function saveLearningTaskDraft(draft: GenerateDraft): Promise<ActionResult> {
  try {
    const identity = await getCurrentIdentity();
    await writeGenerateDraft(identity.username, draft, await getMasterSubjectScope(identity.username));
    return { ok: true, data: undefined };
  } catch (error) {
    return failure(error);
  }
}

/**
 * Generates a batch of tasks. Titles already on the list are sent as history so
 * the model does not suggest them again.
 */
export async function generateLearningTasks(input: TaskFormValues): Promise<ActionResult<GuideTaskResult>> {
  try {
    const parsed = FormSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "The form is incomplete. Reload the page and try again." };
    const values = parsed.data;
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    const current = await readTaskList(identity.username, scope);
    const done = listHistory(current.filter((task) => task.done), HISTORY_LIMIT);
    const open = listHistory(current.filter((task) => !task.done), HISTORY_LIMIT);

    const subject = requireText(values.subject, "Subject", 200);
    const goal = requireText(values.goal, "Goal", 500);
    const currentLevel = requireOption(values.currentLevel, CURRENT_LEVELS, "Current level");
    const numTasks = clampCount(values.count, 1, MAX_TASKS);
    const previousTasks = optionalLines(done, "Tasks already completed", HISTORY_LIMIT);
    const openTasks = optionalLines(open, "Tasks already on the list", HISTORY_LIMIT);
    const customInstructions = optionalText(values.instructions, "Instructions", 1000) ?? "Focus on best practices.";

    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: taskGuideInstructions,
      sections: [
        { label: "Variation seed", value: variationSeed() },
        { label: "Subject", value: subject },
        { label: "Goal", value: goal },
        { label: "Current level", value: currentLevel },
        { label: "Number of tasks", value: String(numTasks) },
        { label: "Tasks already completed", value: previousTasks },
        { label: "Tasks on the list, not done yet", value: openTasks },
        { label: "Instructions", value: customInstructions },
      ],
      schema: taskGuideSchema,
      toolName: "generate_learning_tasks",
      toolDescription: "Return the mentor feedback and the list of learning tasks.",
      orderRule: taskGuideOrder,
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    const batch = normalizeGuideTasks(result.data);
    // Saved here as well as by the page, so the tasks survive if the user left while they were written.
    if (batch.tasks.length > 0) {
      await writeGenerateDraft(identity.username, { form: values, batch }, scope).catch((error: unknown) => {
        console.error("[learning-tasks] Could not save the generated batch:", error);
      });
    }
    return { ok: true, data: batch };
  } catch (error) {
    return failure(error);
  }
}

/**
 * Adds the tasks the user kept to the saved list. Titles already on the list are
 * skipped. Runs on the server so it always works on the latest saved list.
 */
export async function addGeneratedTasks(
  picks: GuideTask[],
): Promise<ActionResult<{ tasks: LearningTask[]; added: number; skipped: number; message: string }>> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    if (!scope.activeId) return { ok: false, error: NO_SUBJECT_ERROR };
    const candidates = normalizeGuideTasks({ taskList: picks.slice(0, MAX_TASKS) }).tasks;
    if (candidates.length === 0) return { ok: false, error: "Select at least one task to add." };

    // The append runs inside the locked update, so it works on the list as it is at write time.
    const holder: { result: AppendResult | null } = { result: null };
    await updateTaskList(identity.username, scope, (current) => {
      const appended = appendTasks(current, candidates, {
        now: new Date().toISOString(),
        newId: () => crypto.randomUUID(),
      });
      holder.result = appended;
      return appended.tasks;
    });
    const result = holder.result;
    if (!result) throw new Error("Request failed.");
    return {
      ok: true,
      data: {
        tasks: result.tasks,
        added: result.added,
        skipped: result.skipped,
        message: describeAppend(result.added, result.skipped),
      },
    };
  } catch (error) {
    return failure(error);
  }
}
