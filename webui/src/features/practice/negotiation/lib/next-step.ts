// src/features/practice/negotiation/lib/next-step.ts
/**
 * Pure: the one line under the composer that says what to do next. It reads only what is on screen,
 * so it needs no model call and never reaches the opponent or the coach.
 */

export interface NextStepInput {
  /** The session has been evaluated and closed. */
  complete: boolean;
  /** How many messages the person has sent to the opponent. */
  sentMessages: number;
  /** The text in the composer, not yet sent. */
  draft: string;
}

export function nextStep({ complete, sentMessages, draft }: NextStepInput): string {
  if (complete) return "";
  if (draft.trim().length > 0) {
    return sentMessages === 0
      ? "Send it to open the talk, or ask the coach first to see how it reads."
      : "Send it, or ask the coach first. The other side will not see the coach's notes.";
  }
  if (sentMessages === 0) {
    return "Write your opening. Your first message sets the tone for the rest of the talk.";
  }
  return "Keep the talk going. When it has ended, choose End & evaluate for your debrief.";
}
