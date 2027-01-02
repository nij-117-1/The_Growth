"use server";
/**
 * MCQ sets, kept on the server (docs/GAME_RULES.md: Practice mode and Test mode).
 * The server makes the set, holds the answer key, checks every answer, keeps the clock for a test,
 * grades the set, and writes the result to the activity log once. The browser gets only what it may show.
 */
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { recordActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeAction, UserFacingError, unwrapAction, type ActionResult } from "@/lib/action-result";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { McqFormSchema, type McqFormValues } from "../types";
import { generateMcqAction } from "./generateMcq";
import {
  CONFIDENCE_VALUES,
  DIFFICULTY_POINTS,
  MCQ_MODES,
  OPTION_KEYS,
  deadlineFor,
  gradeSet,
  isTimeUp,
  revealOf,
  viewOf,
  type AnswerState,
  type McqMode,
  type McqSetRecord,
  type McqSetView,
  type SetOutcome,
  type SetPlace,
} from "../lib/mcq-rules";
import { addSet, changeSet, placeFor, readSets, readSettings, saveSettings, topicForSet, type McqSettings, type Where } from "../lib/mcq-store";
import type { Confidence } from "../lib/quiz-progress";

export interface McqReveal {
  correct_answer: string;
  explanation: string;
}

/** What the browser may know about a set at any moment. Answers and reveals only where the rules allow. */
export interface McqSetState {
  status: "open" | "submitted";
  deadline: string | null;
  serverNow: string;
  /** By question index. */
  answers: Record<string, { selected?: string; confidence?: Confidence }>;
  /** By question index. Practice reveals what was answered; both modes reveal everything once submitted. */
  reveals: Record<string, McqReveal>;
  outcome: SetOutcome | null;
}

const isMode = (value: unknown): value is McqMode => (MCQ_MODES as readonly unknown[]).includes(value);

function stateOf(record: McqSetRecord, nowMs: number): McqSetState {
  const answers: McqSetState["answers"] = {};
  const reveals: McqSetState["reveals"] = {};
  const finished = record.status === "submitted";
  record.questions.forEach((question, index) => {
    const answer = record.answers[String(index)];
    if (answer?.selected !== undefined) {
      answers[String(index)] = { selected: answer.selected, confidence: answer.confidence };
      if (finished || record.mode === "practice") reveals[String(index)] = revealOf(question);
    } else if (finished) {
      reveals[String(index)] = revealOf(question);
    }
  });
  return {
    status: record.status,
    deadline: record.deadline,
    serverNow: new Date(nowMs).toISOString(),
    answers,
    reveals,
    outcome: record.outcome,
  };
}

/** Records the result once, in the activity log. Same key as the set, so it can never count twice. */
async function recordResult(username: string, record: McqSetRecord, where: Where, outcome: SetOutcome): Promise<void> {
  const now = new Date();
  const saved = await recordActivity(username, [
    {
      key: `mcq:${record.id}`,
      day: dateKey(now),
      at: now.toISOString(),
      source: "practice",
      area: "knowledge",
      proof: "measured",
      label: record.mode === "test" ? "MCQ test" : "MCQ set",
      correct: outcome.right,
      total: outcome.total,
      difficulty: DIFFICULTY_POINTS[record.difficulty] ?? 2,
      help: outcome.help,
      masterSubjectId: where.skillId,
      ...(where.subskillId ? { subskillId: where.subskillId } : {}),
    },
  ]);
  if (!saved) console.error("[mcq] The result of a set could not be written to the log.");
}

/** Submits an open set. Safe to call again: the first result stands. */
function finalize(record: McqSetRecord, nowMs: number): { outcome: SetOutcome; newlySubmitted: boolean } {
  if (record.status === "submitted" && record.outcome) return { outcome: record.outcome, newlySubmitted: false };
  const outcome = gradeSet(record, isTimeUp(record, nowMs));
  record.status = "submitted";
  record.outcome = outcome;
  return { outcome, newlySubmitted: true };
}

/** Makes a new set from a form. With `extendFrom`, the questions of an earlier set come first (practice only). */
export async function createMcqSet(input: {
  values: McqFormValues;
  where: Where;
  mode: McqMode;
  extendFrom?: string | null;
}): Promise<ActionResult<McqSetView>> {
  return safeAction(async () => {
    const { username } = await validateIdentity();
    if (!isMode(input.mode)) throw new UserFacingError("Choose practice or test.");
    if (input.extendFrom && input.mode === "test") throw new UserFacingError("A test cannot be extended. Make a new test.");
    const parsed = McqFormSchema.safeParse(input.values);
    if (!parsed.success) throw new UserFacingError(parsed.error.issues[0]?.message ?? "Check the form.");
    const place = await placeFor(username, input.where);
    // The server sets the topic (see topicForSet), whatever the browser sent.
    const values = { ...parsed.data, topic: await topicForSet(username, input.where, parsed.data.topic) };

    const generated = unwrapAction(await generateMcqAction(values));
    let questions = generated.questions;
    if (input.extendFrom) {
      const previous = (await readSets(username, place)).find((record) => record.id === input.extendFrom);
      if (previous) questions = [...previous.questions, ...questions];
    }

    const createdAt = new Date().toISOString();
    const record: McqSetRecord = {
      id: randomUUID(),
      createdAt,
      topic: values.topic,
      difficulty: values.difficulty_level,
      mode: input.mode,
      contextSetting: parsed.data.context_setting,
      deadline: input.mode === "test" ? deadlineFor(createdAt, parsed.data.difficulty_level, questions.length) : null,
      questions,
      answers: {},
      status: "open",
      outcome: null,
    };
    await addSet(username, place, record);

    const settings: McqSettings = {
      question_type: parsed.data.question_type,
      num_questions: parsed.data.num_questions,
      difficulty_level: parsed.data.difficulty_level,
      context_setting: parsed.data.context_setting,
      custom_instructions: parsed.data.custom_instructions,
    };
    await saveSettings(username, place, settings).catch((error) => console.error("[mcq] Could not save the settings:", error));
    revalidatePath("/test-yourself/mcq");
    // The place as the server resolved it, so a merged subskill is recorded under the one it now belongs to.
    const resolved: SetPlace = place.area === "skill" ? { skillId: place.skillId, subskillId: place.subskillId ?? null } : { skillId: null, subskillId: null };
    return viewOf(record, resolved);
  });
}

/** The set as the browser may see it now. */
export async function getMcqSet(input: { where: Where; setId: string }): Promise<ActionResult<McqSetState>> {
  return safeAction(async () => {
    const { username } = await validateIdentity();
    const place = await placeFor(username, input.where);
    const record = (await readSets(username, place)).find((item) => item.id === input.setId);
    if (!record) throw new UserFacingError("That set no longer exists.");
    return stateOf(record, Date.now());
  });
}

/** Answers one question, or changes the answer or the confidence. Practice reveals the answer at once. */
export async function answerMcq(input: {
  where: Where;
  setId: string;
  index: number;
  option?: string;
  confidence?: string;
}): Promise<ActionResult<{ reveal: McqReveal | null; finished: boolean; outcome: SetOutcome | null; correct: boolean | null }>> {
  return safeAction(async () => {
    const { username } = await validateIdentity();
    const place = await placeFor(username, input.where);
    if (!Number.isInteger(input.index) || input.index < 0) throw new UserFacingError("That question does not exist.");
    if (input.option !== undefined && !(OPTION_KEYS as readonly string[]).includes(input.option)) {
      throw new UserFacingError("Choose A, B, C or D.");
    }
    if (input.confidence !== undefined && !CONFIDENCE_VALUES.includes(input.confidence as Confidence)) {
      throw new UserFacingError("That confidence is not known.");
    }

    const now = Date.now();
    const { record, reply } = await changeSet(username, place, input.setId, (current) => {
      if (input.index >= current.questions.length) throw new UserFacingError("That question does not exist.");
      if (current.status === "submitted") throw new UserFacingError("This set is finished.");
      if (isTimeUp(current, now)) {
        // Too late: the answers so far are sent, and the rest count as wrong.
        return { timeUp: true as const, finalized: finalize(current, now) };
      }
      const key = String(input.index);
      const answer: AnswerState = current.answers[key] ?? { retries: 0 };
      if (input.option !== undefined) {
        if (current.mode === "practice" && answer.selected !== undefined) {
          throw new UserFacingError("Try again first, then answer.");
        }
        answer.selected = input.option;
        if (current.mode === "practice" && answer.firstSelected === undefined) answer.firstSelected = input.option;
      }
      if (input.confidence !== undefined) {
        if (answer.selected === undefined) throw new UserFacingError("Answer first, then say how sure you were.");
        answer.confidence = input.confidence as Confidence;
      }
      current.answers[key] = answer;
      return { timeUp: false as const, answer };
    });

    if (reply.timeUp) {
      if (reply.finalized.newlySubmitted) await recordResult(username, record, input.where, reply.finalized.outcome);
      return { reveal: null, finished: true, outcome: reply.finalized.outcome, correct: null };
    }
    const question = record.questions[input.index];
    const answer = reply.answer;
    const correct = record.mode === "practice" && answer.selected !== undefined ? answer.selected === question.correct_answer : null;
    return {
      reveal: record.mode === "practice" && answer.selected !== undefined ? revealOf(question) : null,
      finished: false,
      outcome: null,
      correct,
    };
  });
}

/** Practice only: a wrong answer is tried again. Each try again counts as help. */
export async function retryMcq(input: { where: Where; setId: string; indexes: number[] }): Promise<ActionResult<true>> {
  return safeAction(async () => {
    const { username } = await validateIdentity();
    const place = await placeFor(username, input.where);
    if (!input.indexes.every((index) => Number.isInteger(index) && index >= 0)) throw new UserFacingError("That question does not exist.");
    await changeSet(username, place, input.setId, (current) => {
      if (current.mode !== "practice") throw new UserFacingError("A test cannot be tried again.");
      if (current.status === "submitted") throw new UserFacingError("This set is finished.");
      for (const index of input.indexes) {
        const key = String(index);
        const answer = current.answers[key];
        if (answer?.selected === undefined) continue;
        current.answers[key] = { ...answer, selected: undefined, confidence: undefined, retries: answer.retries + 1 };
      }
      return true;
    });
    return true as const;
  });
}

/** Sends the set in: a test is over, or a practice set is done. Time up in a test also ends it here. */
export async function finishMcqSet(input: { where: Where; setId: string }): Promise<ActionResult<{ outcome: SetOutcome }>> {
  return safeAction(async () => {
    const { username } = await validateIdentity();
    const place = await placeFor(username, input.where);
    const now = Date.now();
    const { record, reply } = await changeSet(username, place, input.setId, (current) => finalize(current, now));
    if (reply.newlySubmitted) await recordResult(username, record, input.where, reply.outcome);
    revalidatePath("/test-yourself/mcq");
    return { outcome: reply.outcome };
  });
}

/** The person's last settings for this place, to start the form with. Null when none are saved yet. */
export async function getMcqSettings(input: { where: Where }): Promise<ActionResult<McqSettings | null>> {
  return safeAction(async () => {
    const { username } = await validateIdentity();
    const place = await placeFor(username, input.where);
    return readSettings(username, place);
  });
}
