// src/features/learning/projects/lib/session.ts
/**
 * Client-safe helpers for the generate page: the saved session shape (ideas
 * and rejections, kept across reloads), the "Not for me" reasons, the feedback
 * text sent to the model, and the plain-text brief for copying.
 */
import type { ProjectRecommendation, ProjectRecommenderResponse } from "../types";
import { MAX_FEEDBACK_CHARS } from "../types";

export const REJECT_REASONS = [
  { id: "too_easy", label: "Too easy" },
  { id: "too_hard", label: "Too hard" },
  { id: "off_topic", label: "Not what I want" },
  { id: "known", label: "I already know this" },
] as const;

export type RejectReasonId = (typeof REJECT_REASONS)[number]["id"];

export interface RejectedIdea {
  title: string;
  reason: string;
}

/** Everything the generate page keeps between reloads: batches of ideas and what was rejected. */
export interface GenerateSession {
  batches: ProjectRecommenderResponse[];
  rejected: RejectedIdea[];
}

export const EMPTY_SESSION: GenerateSession = { batches: [], rejected: [] };

const MAX_REJECTED_SENT = 20;
const MAX_TITLE_SENT = 120;

/**
 * Builds the feedback text for the model from the latest rejections. Titles are
 * cut short, and the text stays under the server's character limit.
 */
export function feedbackNotes(rejected: RejectedIdea[]): string {
  const lines: string[] = [];
  for (const idea of rejected.slice(-MAX_REJECTED_SENT)) {
    const title = idea.title.length > MAX_TITLE_SENT ? `${idea.title.slice(0, MAX_TITLE_SENT - 1)}…` : idea.title;
    lines.push(`- "${title}" was rejected: ${idea.reason}`);
  }
  let text = lines.join("\n");
  if (text.length > MAX_FEEDBACK_CHARS) text = text.slice(text.length - MAX_FEEDBACK_CHARS);
  return text;
}

/** Plain-text brief for one idea, ready to paste into a note or a chat. */
export function projectBrief(project: ProjectRecommendation): string {
  const list = (title: string, items: string[]) =>
    items.length > 0 ? `\n${title}:\n${items.map((item) => `- ${item}`).join("\n")}\n` : "";
  const hours = typeof project.estimated_hours === "number" ? `\nEstimated time: ${project.estimated_hours} hours` : "";
  return [
    project.title,
    project.description.trim(),
    hours,
    list("Key concepts", project.key_concepts),
    list("Prerequisites", project.prerequisites),
    list("Deliverables", project.deliverables),
    list("Stretch goals", project.stretch_goals),
  ]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
