// src/features/learning/topic-of-the-day/types.ts

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export interface TopicOfTheDayFormValues {
  focus: string;
  level: string;
  context: string;
  customInstructions: string;
}

/** The content the model returns for one topic. */
export interface TopicOfTheDay {
  date: string;
  title: string;
  whyItMatters: string;
  keyIdeas: string[];
  explanation: string;
  workedExample: string;
  starterQuestion: string;
  tryToday: string;
}

export interface SavedTopic extends TopicOfTheDay {
  id: string;
  broadId: string;
  focus: string;
  createdAt: number;
  masterSubjectId?: string;
}

export interface BroadTopic {
  id: string;
  name: string;
  masterSubjectId?: string;
}

export interface TopicLibrary {
  broadTopics: BroadTopic[];
  topics: SavedTopic[];
}
