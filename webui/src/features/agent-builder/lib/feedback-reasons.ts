// src/features/agent-builder/lib/feedback-reasons.ts
/**
 * Reasons offered after a thumbs down. Kept apart from message-feedback.ts, which
 * is server-only, so the chat UI can show the same list the server validates against.
 */

export const FEEDBACK_REASONS = [
  { value: "inaccurate", label: "Inaccurate" },
  { value: "instructions", label: "Didn't follow instructions" },
  { value: "unclear", label: "Unclear or too long" },
  { value: "other", label: "Other" },
] as const;

export type FeedbackReason = (typeof FEEDBACK_REASONS)[number]["value"];

export function isFeedbackReason(value: unknown): value is FeedbackReason {
  return FEEDBACK_REASONS.some((reason) => reason.value === value);
}
