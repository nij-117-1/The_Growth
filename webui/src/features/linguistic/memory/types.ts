/** Learner memory: what went wrong and what has been practised. Saved words live in ../words. */
import { z } from "zod";

export const MistakeSchema = z.object({
  language: z.string().min(1).max(100),
  /** What the learner said or chose. */
  wrong: z.string().max(500),
  /** The correct form, in the target language. */
  right: z.string().min(1).max(500),
  /** A short explanation or meaning, in the native language. */
  note: z.string().max(500),
  /** Engine or tool that saw it, for example "roleplay". */
  activity: z.string().min(1).max(40),
  count: z.number().int().min(1),
  lastAt: z.string(),
});
export type Mistake = z.infer<typeof MistakeSchema>;

export const PracticeEntrySchema = z.object({
  language: z.string().min(1).max(100),
  activity: z.string().min(1).max(40),
  /** A place id from shared/places, or a short topic. */
  topic: z.string().max(200),
  times: z.number().int().min(1),
  lastAt: z.string(),
});
export type PracticeEntry = z.infer<typeof PracticeEntrySchema>;

export interface LearnerMemory {
  mistakes: Mistake[];
  practice: PracticeEntry[];
}

export const NewMistakeSchema = MistakeSchema.pick({ wrong: true, right: true, note: true, activity: true }).extend({
  wrong: z.string().trim().max(500),
  right: z.string().trim().min(1).max(500),
  note: z.string().trim().max(500),
});
export type NewMistake = z.input<typeof NewMistakeSchema>;

export const NewPracticeSchema = z.object({
  activity: z.string().trim().min(1).max(40),
  topic: z.string().trim().max(200),
});
export type NewPractice = z.input<typeof NewPracticeSchema>;
