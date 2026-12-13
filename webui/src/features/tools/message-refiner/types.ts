// src/features/tools/message-refiner/types.ts
// Ported from android/src/features/message-refiner/types.ts.

export type MessageTone = "friendly" | "professional" | "concise" | "persuasive" | "empathetic" | "apologetic" | "assertive";

export interface MessageRefinerFormValues {
  message: string;
  tone: MessageTone;
  audience: string;
  goal: string;
}

export interface MessageRefinerResult {
  refinedMessage: string;
  subjectLine: string;
  changes: string[];
}

export interface MessageEditValues {
  message: string;
  subjectLine: string;
  instruction: string;
  tone: MessageTone;
  audience: string;
  goal: string;
}

/** Result shape returned by every server action in this feature. */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
