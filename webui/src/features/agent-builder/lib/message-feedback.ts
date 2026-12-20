// src/features/agent-builder/lib/message-feedback.ts
/**
 * Thumbs up or down on agent replies, stored per owner and conversation in
 * DATA_DIR/message-feedback.json. Only the server reads or writes this file, and
 * callers pass the owner's resource id, so one user never sees another's ratings.
 */
import "server-only";
import { dataFile, readJsonFile, updateJsonFile } from "./json-store";

export type FeedbackRating = "up" | "down";

/** Ratings by conversation key, then by message id. */
type FeedbackFile = Record<string, Record<string, FeedbackRating>>;

const FEEDBACK_FILE = "message-feedback.json";
const REASON_FILE = "message-feedback-reasons.json";

import type { FeedbackReason } from "./feedback-reasons";

export { FEEDBACK_REASONS, isFeedbackReason, type FeedbackReason } from "./feedback-reasons";

/** Reasons by conversation key, then by message id. Only thumbs-down replies have one. */
type ReasonFile = Record<string, Record<string, FeedbackReason>>;

function threadKey(resourceId: string, threadId: string): string {
  return JSON.stringify([resourceId, threadId]);
}

export async function listFeedbackReasons(resourceId: string, threadId: string): Promise<Record<string, FeedbackReason>> {
  const all = await readJsonFile<ReasonFile>(dataFile(REASON_FILE), {});
  return all[threadKey(resourceId, threadId)] ?? {};
}

export async function listFeedback(resourceId: string, threadId: string): Promise<Record<string, FeedbackRating>> {
  const all = await readJsonFile<FeedbackFile>(dataFile(FEEDBACK_FILE), {});
  return all[threadKey(resourceId, threadId)] ?? {};
}

/**
 * Sets a rating, or clears it when rating is null. A reason is kept only with a
 * thumbs down, so changing to thumbs up or clearing the rating drops it.
 */
export async function saveFeedback(
  resourceId: string,
  threadId: string,
  messageId: string,
  rating: FeedbackRating | null,
  reason: FeedbackReason | null = null,
): Promise<void> {
  await updateJsonFile<FeedbackFile, void>(dataFile(FEEDBACK_FILE), {}, (data) => {
    const key = threadKey(resourceId, threadId);
    const thread = { ...(data[key] ?? {}) };
    if (rating) thread[messageId] = rating;
    else delete thread[messageId];
    return { data: { ...data, [key]: thread }, result: undefined };
  });
  await updateJsonFile<ReasonFile, void>(dataFile(REASON_FILE), {}, (data) => {
    const key = threadKey(resourceId, threadId);
    const thread = { ...(data[key] ?? {}) };
    if (rating === "down" && reason) thread[messageId] = reason;
    else delete thread[messageId];
    return { data: { ...data, [key]: thread }, result: undefined };
  });
}
