// src/features/learning/sessions-hub/lib/hub-items.ts
/**
 * Pure mapping from each feature's own session summary to a HubItem, plus the newest-first sort.
 * No I/O here, so it can be tested without the server.
 */
import type { HubItem, HubToolId } from "../types";

export interface SkillTreeSummaryLike {
  id: string;
  topic: string;
  updated_at: string;
  level_count: number;
  root_skill_count: number;
}

export interface PathSummaryLike {
  id: string;
  title: string;
  updatedAt: string;
  hasPlan: boolean;
}

export interface CourseSessionLike {
  id: string;
  name: string;
  updatedAt: string;
}

export function skillTreeItems(trees: SkillTreeSummaryLike[]): HubItem[] {
  return trees.map((tree) => ({
    key: `skill-architect:${tree.id}`,
    tool: "skill-architect",
    id: tree.id,
    title: tree.topic,
    updatedAt: tree.updated_at,
    detail: `${tree.level_count} levels · ${tree.root_skill_count} root skills`,
    href: `/learning/skill-architect/${encodeURIComponent(tree.id)}`,
  }));
}

export function pathItems(paths: PathSummaryLike[]): HubItem[] {
  return paths.map((path) => ({
    key: `one-percent:${path.id}`,
    tool: "one-percent",
    id: path.id,
    title: path.title,
    updatedAt: path.updatedAt,
    detail: path.hasPlan ? "Plan saved" : "No plan yet",
    href: `/learning/how-to-be-1-percent?session=${encodeURIComponent(path.id)}`,
  }));
}

export function courseItems(courses: CourseSessionLike[]): HubItem[] {
  return courses.map((course) => ({
    key: `course-builder:${course.id}`,
    tool: "course-builder",
    id: course.id,
    title: course.name,
    updatedAt: course.updatedAt,
    detail: "Course session",
    href: `/learning/course-builder?session=${encodeURIComponent(course.id)}`,
  }));
}

/** Explainer conversations. `tab` is the ?tool= value on the Explain page. */
export function conversationItems(tool: HubToolId, tab: string, sessions: CourseSessionLike[]): HubItem[] {
  return sessions.map((session) => ({
    key: `${tool}:${session.id}`,
    tool,
    id: session.id,
    title: session.name,
    updatedAt: session.updatedAt,
    detail: "Conversation",
    href: `/learning/explainer?tool=${encodeURIComponent(tab)}&session=${encodeURIComponent(session.id)}`,
  }));
}

/** Newest first. Returns a new array. */
export function sortNewestFirst(items: HubItem[]): HubItem[] {
  return [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
