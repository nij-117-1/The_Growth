/**
 * Story Sayer data. A thread is one growing story; each chapter teaches one topic.
 * Stored per owner in the user-data namespace "story-sayer".
 */
import { z } from "zod";
import type { SchedulerState } from "../../memory-revision/lib/scheduler";

export const MAX_CHAPTERS = 12;
export const MAX_THREADS = 100;
export const MAX_TOPIC = 160;
export const MAX_NOTES = 6000;

export const STORY_STYLES = ["Detective mystery", "Adventure quest", "Everyday workplace", "Science fiction"] as const;

const topic = z.string().trim().min(2, "Enter a topic of at least 2 characters").max(MAX_TOPIC);
const notes = z.string().trim().max(MAX_NOTES, `Keep notes under ${MAX_NOTES} characters`).default("");

export const StartThreadSchema = z.object({ topic, notes, style: z.enum(STORY_STYLES) });
export type StartThreadInput = z.input<typeof StartThreadSchema>;

export const AddChapterSchema = z.object({
  topic,
  notes,
  /** Chapter this is a subtopic of. Null continues the story as a new topic. */
  parentId: z.string().max(64).nullable().default(null),
});
export type AddChapterInput = z.input<typeof AddChapterSchema>;

export const CorrectionSchema = z.string().trim().max(600, "Keep the correction under 600 characters").default("");

export interface Fact {
  fact: string;
  /** The sentence of the story said to carry this fact. */
  quote: string;
  /** True when that sentence really is in the story (checked in code, not by the model). */
  inStory: boolean;
}

export interface Entity {
  /** The real term, e.g. "Depends". */
  name: string;
  kind: string;
  meaning: string;
  /** Its character or object in the story. Fixed the first time the entity appears. */
  persona: string;
}

export interface Link {
  from: string;
  relation: string;
  to: string;
  why: string;
}

export interface Question {
  question: string;
  answer: string;
}

export interface Chapter {
  id: string;
  parentId: string | null;
  topic: string;
  notes: string;
  title: string;
  bridge: string;
  narrative: string;
  facts: Fact[];
  /** Only the entities this chapter introduced. */
  entities: Entity[];
  links: Link[];
  questions: Question[];
  nextTopics: string[];
  createdAt: string;
}

export interface StoryThread {
  id: string;
  masterSubjectId: string;
  title: string;
  style: (typeof STORY_STYLES)[number];
  chapters: Chapter[];
  sched: Omit<SchedulerState, "dueAt">;
  dueAt: string;
  lastReviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
