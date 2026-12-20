// src/features/learning/memory-revision/actions/crud.ts
/**
 * Server Actions for saved memory sets. The owner always comes from the
 * authenticated session. Review timing reuses the question bank's Leitner rules.
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { applyReview } from "@/features/learning/memory-questions/lib/review";
import { safeParse } from "@/lib/validate";
import {
  SaveMemorySetInputSchema,
  SetProgressInputSchema,
  UpdateMemorySetInputSchema,
  type MemorySet,
  type SaveMemorySetInput,
  type UpdateMemorySetInput,
} from "../types";
import {
  deleteSet as dbDelete,
  getSet as dbGet,
  insertSet as dbInsert,
  listSets as dbList,
  saveSet as dbSave,
  updateSetContent as dbUpdateContent,
  updateSetProgress as dbUpdateProgress,
} from "../lib/db";

const TITLE_LENGTH = 60;
const DAY_MS = 86_400_000;

function titleFrom(topic: string): string {
  const oneLine = topic.replace(/\s+/g, " ").trim();
  return oneLine.length > TITLE_LENGTH ? `${oneLine.slice(0, TITLE_LENGTH)}…` : oneLine;
}

export async function saveMemorySetAction(input: SaveMemorySetInput): Promise<MemorySet> {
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

/**
 * Records a revision: "remembered" lengthens the gap, "needs practice" brings it back soon.
 * A review before the set is due is early: it is counted and marked, but a "remembered"
 * does not move the schedule (same rule as the question bank's early practice).
 */
export async function reviewMemorySetAction(id: string, remembered: boolean): Promise<MemorySet> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  const current = await dbGet(id, identity.username, scope);
  if (!current) throw new Error("That saved set no longer exists.");

  const now = new Date();
  const early = Date.parse(current.dueAt) > now.getTime();
  const review = applyReview(
    { box: current.box, dueAt: current.dueAt, timesAsked: current.timesReviewed, timesCorrect: current.timesRemembered, lastAskedAt: current.lastReviewedAt },
    remembered,
    now,
    early,
  );
  const next: MemorySet = {
    ...current,
    box: review.box,
    dueAt: review.dueAt,
    timesReviewed: review.timesAsked,
    timesRemembered: review.timesCorrect,
    lastReviewedAt: review.lastAskedAt,
    lastReviewEarly: early,
    updatedAt: now.toISOString(),
  };
  const saved = await dbSave(next, identity.username, scope);
  if (!saved) throw new Error("Could not save your review. Please try again.");
  return saved;
}

/** Renames a set and edits its memory hooks. The topic, schedule and review history are not changed. */
export async function updateMemorySetAction(id: string, input: UpdateMemorySetInput): Promise<MemorySet> {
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
}

/**
 * Saves which retention steps are done for one set. Only this field changes, so it cannot
 * undo a review or an edit. The list is the full set of done step indexes.
 */
export async function setMemorySetProgressAction(id: string, completedSteps: number[]): Promise<MemorySet> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  const payload = safeParse(SetProgressInputSchema, { completed_steps: completedSteps }, "Invalid progress");
  const saved = await dbUpdateProgress(id, identity.username, scope, payload.completed_steps);
  if (!saved) throw new Error("That saved set no longer exists.");
  return saved;
}

export async function deleteMemorySetAction(id: string): Promise<boolean> {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return dbDelete(id, identity.username, scope);
}
