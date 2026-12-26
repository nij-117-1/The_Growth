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
  /** Level used to make the topic. Added later, so older topics may not have it. */
  level?: string;
  /** Epoch ms when today's task was marked done. Absent means not done. */
  doneAt?: number;
}

/** The teacher persona for one broader topic. Written by the model when the broader topic is made. */
export interface BroadPersona {
  /** One line: who the teacher is and how they teach. */
  persona: string;
  /** The system prompt every topic under this broader topic is written with. */
  systemPrompt: string;
}

export interface BroadTopic extends Partial<BroadPersona> {
  id: string;
  name: string;
  masterSubjectId?: string;
}

export interface TopicLibrary {
  broadTopics: BroadTopic[];
  topics: SavedTopic[];
}
