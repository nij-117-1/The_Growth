// src/features/learning/memory-revision/actions/crud.ts
/**
 * Server Actions for saved memory sets. The owner always comes from the
 * authenticated session. Review timing comes from lib/scheduler.ts.
 */
"use server";

import { asResult, type ActionResult } from "@/features/learning/memory-helper/lib/action-result";
import { recordLearning } from "@/features/learning/lib/activity";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { safeParse } from "@/lib/validate";
import { mergeQuestions } from "@/features/learning/memory-questions/lib/db";
import {
  SaveMemorySetInputSchema,
  SetProgressInputSchema,
  UpdateMemorySetInputSchema,
  GradeSchema,
  type MemorySet,
  type SaveMemorySetInput,
  type UpdateMemorySetInput,
} from "../types";
import {
  deleteSet as dbDelete,
  getSet as dbGet,
  insertSet as dbInsert,
  listSets as dbList,
  updateSet as dbUpdate,
  updateSetContent as dbUpdateContent,
  updateSetProgress as dbUpdateProgress,
} from "../lib/db";
import { buildDueQueue, type DueQueue } from "../lib/queue";
import { missedItemsOf, planMissed } from "../lib/missed";
import { applyGrade, isNewSet } from "../lib/review-set";
import type { Grade } from "../lib/scheduler";

const TITLE_LENGTH = 60;
const DAY_MS = 86_400_000;

function titleFrom(topic: string): string {
  const oneLine = topic.replace(/\s+/g, " ").trim();
  return oneLine.length > TITLE_LENGTH ? `${oneLine.slice(0, TITLE_LENGTH)}…` : oneLine;
}

export async function saveMemorySetAction(input: SaveMemorySetInput): Promise<ActionResult<MemorySet>> {
  return asResult(async () => {
    const identity = await validateIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    if (!scope.activeId) throw new Error("Choose a master subject first from the Learning page.");
    const payload = safeParse(SaveMemorySetInputSchema, input, "Invalid memory set");

    const now = new Date();
    const set: MemorySet = {
      id: crypto.randomUUID(),
      owner: identity.username,
      masterSubjectId: scope.activeId,
      title: titleFrom(payload.topic),
      topic: payload.topic,
      technique: payload.technique,
      technique_used: payload.result.technique_used,
      explanation: payload.result.explanation,
      memory_hooks: payload.result.memory_hooks,
      retention_plan: payload.result.retention_plan,
      // First revision a day after saving, then the gap grows with each "Remembered".
      box: 1,
      dueAt: new Date(now.getTime() + DAY_MS).toISOString(),
      timesReviewed: 0,
      timesRemembered: 0,
      lastReviewedAt: null,
      // Only written when the caller sent progress, so new sets without it look the same as before.
      ...(payload.completed_steps ? { completed_steps: payload.completed_steps } : {}),
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    await dbInsert(set);
    return set;
  });
}

export async function loadMemorySetsAction(): Promise<{ sets: MemorySet[]; asOf: number }> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return { sets: await dbList(identity.username, scope), asOf: Date.now() };
}

export async function getMemorySetAction(id: string): Promise<{ set: MemorySet | null; asOf: number }> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return { set: await dbGet(id, identity.username, scope), asOf: Date.now() };
}

/** Today's due queue for the active subject: ordered ids and titles, a count and the next due time. */
export interface DueQueueView {
  items: { id: string; title: string; isNew: boolean }[];
  count: number;
  newCount: number;
  deferredNew: number;
  nextDueAt: string | null;
  asOf: number;
}

function toQueueView(queue: DueQueue, asOf: number): DueQueueView {
  return {
    items: queue.items.map((set) => ({ id: set.id, title: set.title, isNew: isNewSet(set) })),
    count: queue.count,
    newCount: queue.newCount,
    deferredNew: queue.deferredNew,
    nextDueAt: queue.nextDueAt,
    asOf,
  };
}

/** The "Due now" queue. Reads the clock here, on the server. */
export async function loadDueQueueAction(): Promise<DueQueueView> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  const asOf = Date.now();
  return toQueueView(buildDueQueue(await dbList(identity.username, scope), new Date(asOf)), asOf);
}

/**
 * Records a graded review (Again, Hard, Good, Easy) and returns the updated set with the refreshed
 * due queue. The change is applied to the stored record under the file lock. A review before the
 * set is due is marked early, and only "Again" moves its schedule.
 */
export async function gradeMemorySetAction(id: string, grade: Grade): Promise<ActionResult<{ set: MemorySet; queue: DueQueueView }>> {
  return asResult(async () => {
    const identity = await validateIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    const parsed = GradeSchema.safeParse(grade);
    if (!parsed.success) throw new Error("Choose Again, Hard, Good or Easy.");
    const now = new Date();
    const saved = await dbUpdate(id, identity.username, scope, (current) => applyGrade(current, parsed.data, now));
    if (!saved) throw new Error("That saved set no longer exists.");
    await recordLearning(identity.username, `revision:${id}:${now.toISOString().slice(0, 10)}`, "Revision review");
    const queue = buildDueQueue(await dbList(identity.username, scope), now);
    return { set: saved, queue: toQueueView(queue, now.getTime()) };
  });
}

/** Renames a set and edits its memory hooks. The topic, schedule and review history are not changed. */
export async function updateMemorySetAction(id: string, input: UpdateMemorySetInput): Promise<ActionResult<MemorySet>> {
  return asResult(async () => {
    const identity = await validateIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    const payload = safeParse(UpdateMemorySetInputSchema, input, "Invalid changes");
    const saved = await dbUpdateContent(
      id,
      identity.username,
      scope,
      { title: payload.title, memory_hooks: payload.memory_hooks },
      new Date().toISOString(),
    );
    if (!saved) throw new Error("That saved set no longer exists.");
    return saved;
  });
}

/**
 * Saves which retention steps are done for one set. Only this field changes, so it cannot
 * undo a review or an edit. The list is the full set of done step indexes.
 */
export async function setMemorySetProgressAction(id: string, completedSteps: number[]): Promise<ActionResult<MemorySet>> {
  return asResult(async () => {
    const identity = await validateIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    const payload = safeParse(SetProgressInputSchema, { completed_steps: completedSteps }, "Invalid progress");
    const saved = await dbUpdateProgress(id, identity.username, scope, payload.completed_steps);
    if (!saved) throw new Error("That saved set no longer exists.");
    return saved;
  });
}

export async function deleteMemorySetAction(id: string): Promise<ActionResult<boolean>> {
  return asResult(async () => {
    const identity = await validateIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    return dbDelete(id, identity.username, scope);
  });
}

/**
 * Puts the ticked items of a set into the question bank, due now. The text comes from the
 * stored set, not the client. Separate from grading, so a failure here never loses a grade.
 */
export async function addMissedItemsAction(id: string, indexes: number[]): Promise<ActionResult<{ added: number; reset: number }>> {
  return asResult(async () => {
    const identity = await validateIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    if (!scope.activeId) throw new Error("Choose a master subject first from the Learning page.");
    if (!Array.isArray(indexes) || indexes.length > 200 || !indexes.every((i) => Number.isInteger(i) && i >= 0)) {
      throw new Error("Invalid missed items");
    }
    const set = await dbGet(id, identity.username, scope);
    if (!set) throw new Error("This set no longer exists.");
    const context = {
      owner: identity.username,
      masterSubjectId: scope.activeId,
      now: new Date().toISOString(),
      newId: () => crypto.randomUUID(),
    };
    return mergeQuestions(identity.username, scope, (current) => planMissed(current, missedItemsOf(set, indexes), context));
  });
}
