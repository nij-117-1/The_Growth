// src/features/learning/learning-tasks/types.ts

/** One generated task, as the model returns it. */
export interface GuideTask {
  title: string;
  description: string;
  difficulty: string;
  learningOutcomes: string[];
  estimatedHours: number | null;
}

export interface GuideTaskResult {
  mentorFeedback: string;
  tasks: GuideTask[];
}

export interface TaskFormValues {
  subject: string;
  goal: string;
  currentLevel: string;
  count: number;
  instructions: string;
}

/** A task on the learning list. Ticks and ids belong to the list, not to the AI. */
export interface LearningTask extends GuideTask {
  id: string;
  done: boolean;
  addedAt: string;
  /** The master subject the task was saved under. Missing on records saved before master subjects. */
  masterSubjectId?: string;
}

/** The generate page's saved state: the form and the batch waiting for review. */
export interface GenerateDraft {
  form: TaskFormValues;
  batch: GuideTaskResult | null;
}

export interface TaskContext {
  now: string;
  newId: () => string;
}

export interface AppendResult {
  tasks: LearningTask[];
  added: number;
  skipped: number;
}

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };
