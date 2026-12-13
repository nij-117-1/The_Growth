// src/features/learning/subtopic-lister/lib/learned.ts
/**
 * Collects what the learner has finished across their roadmaps, grouped by subject. Reads the webui
 * roadmap shape (main_topics with subtopics). Pure and client-safe.
 */
import type { LearnedTopic } from "../types";

interface RoadmapLike {
  subject: string;
  main_topics: {
    title: string;
    done: boolean;
    subtopics: { title: string; done: boolean }[];
  }[];
}

export function summarizeLearned(roadmaps: RoadmapLike[]): LearnedTopic[] {
  const topics: LearnedTopic[] = [];
  for (const roadmap of roadmaps) {
    const items: string[] = [];
    for (const point of roadmap.main_topics) {
      if (point.done) items.push(point.title);
      for (const subtopic of point.subtopics) {
        if (subtopic.done) items.push(subtopic.title);
      }
    }
    if (items.length > 0) topics.push({ subject: roadmap.subject, items });
  }
  return topics;
}

export function formatLearned(topics: LearnedTopic[]): string {
  return topics.map((topic) => `${topic.subject}: ${topic.items.join("; ")}`).join("\n");
}
