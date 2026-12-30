/**
 * Pure helpers that turn a chat into a short progress summary: how many lines the learner has
 * said, how the coach rated them, and whether the goal has been reached. Nothing here is stored;
 * it is computed from the saved chat each time it is shown.
 */
import type { RoleplayUiMessage } from "../types";

export interface ConversationProgress {
  /** Lines the learner has sent in this chat. */
  learnerLines: number;
  /** Character replies that carry coach feedback (one per learner line that was answered). */
  coachedLines: number;
  /** Mean fluency over the coached lines, to one decimal place. Null when nothing is coached yet. */
  averageFluency: number | null;
  goalReached: boolean;
}

export function conversationProgress(messages: readonly RoleplayUiMessage[]): ConversationProgress {
  let learnerLines = 0;
  let total = 0;
  let coachedLines = 0;
  let goalReached = false;
  for (const message of messages) {
    if (message.role === "user") learnerLines += 1;
    const feedback = message.feedback;
    if (!feedback) continue;
    coachedLines += 1;
    total += feedback.fluency_score;
    if (feedback.is_goal_achieved) goalReached = true;
  }
  const averageFluency = coachedLines > 0 ? Math.round((total / coachedLines) * 10) / 10 : null;
  return { learnerLines, coachedLines, averageFluency, goalReached };
}

/** One short line for the page, e.g. "3 lines · average fluency 7.5/10". Empty when nothing was said. */
export function progressLine(progress: ConversationProgress): string {
  if (progress.learnerLines === 0) return "";
  const lines = progress.learnerLines === 1 ? "1 line" : `${progress.learnerLines} lines`;
  if (progress.averageFluency === null) return `${lines} · waiting for coach notes`;
  return `${lines} · average fluency ${progress.averageFluency}/10`;
}
