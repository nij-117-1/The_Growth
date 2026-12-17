// src/features/learning/subtopic-lister/lib/learned.ts
/**
 * Collects what the learner has finished across their roadmaps, grouped by subject. Reads the webui
 * roadmap shape (main_topics with subtopics). Pure and client-safe.
 */
import type { LearnedTopic } from "../types";

interface TreeItem {
  title: string;
  done: boolean;
  subtopics?: TreeItem[];
}

interface RoadmapLike {
  subject: string;
  main_topics: TreeItem[];
}

/** Collects finished titles at every depth, depth-first. */
function collectDone(nodes: TreeItem[], out: string[]): void {
  for (const node of nodes) {
    if (node.done) out.push(node.title);
    collectDone(node.subtopics ?? [], out);
  }
}

export function summarizeLearned(roadmaps: RoadmapLike[]): LearnedTopic[] {
  const topics: LearnedTopic[] = [];
  for (const roadmap of roadmaps) {
    const items: string[] = [];
    collectDone(roadmap.main_topics, items);
    if (items.length > 0) topics.push({ subject: roadmap.subject, items });
  }
  return topics;
}

export function formatLearned(topics: LearnedTopic[]): string {
  return topics.map((topic) => `${topic.subject}: ${topic.items.join("; ")}`).join("\n");
}
