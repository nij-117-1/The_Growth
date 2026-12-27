// src/features/gym/types.ts
/** Client-safe types and limits for Mind Gym. No server imports. */

export const GYM_APPS = ["create", "studio", "think", "feel"] as const;
export type GymApp = (typeof GYM_APPS)[number];

/**
 * One exercise on the shared exercise screen (/gym/x/<id>). Pure data. The server looks it up by id,
 * so the AI instructions never come from the browser.
 */
export interface Exercise {
  /** Unique across all apps, lowercase with hyphens, prefixed by the app: "create-idea-gym". */
  id: string;
  app: GymApp;
  /** Sub-app name shown to the user. */
  title: string;
  /** One plain sentence: what the person does. */
  blurb: string;
  /** Heading that groups exercises on the app page (for example a studio name). */
  group?: string;
  minutes: number;
  /** Where "back" leads. Defaults to the app page. */
  back?: { href: string; label: string };
  input: "text" | "photo" | "either";
  /** Asks for a field ("guitar", "pottery"). The field is sent to the AI as data. */
  usesField?: boolean;
  /** Asks what feels stuck. That text shapes the AI task, so the task fits the real block. */
  askStuck?: boolean;
  /** Personal content: the screen says so and offers saving without AI first. */
  private?: boolean;
  /** Instruction to the AI for writing a fresh task. */
  challenge: string;
  /** At least 5 ready-made tasks, so the exercise works with no AI. */
  starters: string[];
  /** What the AI coach looks at when giving feedback. */
  coach: string;
  placeholder: string;
}

export interface CoachFeedback {
  strength: string;
  improve: string;
  nextStep: string;
  /** A short worked example or answer. Empty when not useful. */
  example: string;
}

export interface Attempt {
  id: string;
  exerciseId: string;
  app: GymApp;
  field: string;
  prompt: string;
  response: string;
  feedback: CoachFeedback | null;
  createdAt: string;
  updatedAt: string;
}

export const LIMITS = { field: 80, prompt: 2000, response: 8000, feedback: 4000, attempts: 500 } as const;

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
