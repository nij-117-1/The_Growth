/** Pure rules for learner memory. */
import { MistakeSchema, PracticeEntrySchema, type LearnerMemory, type Mistake, type NewMistake, type NewPractice, type PracticeEntry } from "./types";

export const MISTAKES_MAX = 200;
export const PRACTICE_MAX = 300;

const same = (a: string, b: string) => a.normalize("NFC").trim().toLocaleLowerCase() === b.normalize("NFC").trim().toLocaleLowerCase();

/** Saved data with damaged entries dropped. */
export function readMemory(raw: unknown): LearnerMemory {
  const data = (typeof raw === "object" && raw !== null ? raw : {}) as { mistakes?: unknown; practice?: unknown };
  return {
    mistakes: (Array.isArray(data.mistakes) ? data.mistakes : []).flatMap((item) => {
      const parsed = MistakeSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    }),
    practice: (Array.isArray(data.practice) ? data.practice : []).flatMap((item) => {
      const parsed = PracticeEntrySchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    }),
  };
}

/** Newest first. The same correction again raises its count. */
export function addMistake(memory: LearnerMemory, language: string, item: NewMistake, now: Date): LearnerMemory {
  const match = (old: Mistake) => same(old.language, language) && same(old.right, item.right);
  const previous = memory.mistakes.find(match);
  const next: Mistake = { ...item, language, count: (previous?.count ?? 0) + 1, lastAt: now.toISOString() };
  return { ...memory, mistakes: [next, ...memory.mistakes.filter((old) => !match(old))].slice(0, MISTAKES_MAX) };
}

export function addPractice(memory: LearnerMemory, language: string, item: NewPractice, now: Date): LearnerMemory {
  const match = (old: PracticeEntry) => same(old.language, language) && old.activity === item.activity && same(old.topic, item.topic);
  const previous = memory.practice.find(match);
  const next: PracticeEntry = { ...item, language, times: (previous?.times ?? 0) + 1, lastAt: now.toISOString() };
  return { ...memory, practice: [next, ...memory.practice.filter((old) => !match(old))].slice(0, PRACTICE_MAX) };
}

/** One language only, the most repeated mistakes first. */
export function memoryFor(memory: LearnerMemory, language: string): LearnerMemory {
  return {
    mistakes: memory.mistakes.filter((item) => same(item.language, language)).sort((a, b) => b.count - a.count),
    practice: memory.practice.filter((item) => same(item.language, language)),
  };
}
