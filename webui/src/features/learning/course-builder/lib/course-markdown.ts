// src/features/learning/course-builder/lib/course-markdown.ts
/**
 * Builds the whole course as one Markdown document: topic, settings, prerequisites, the
 * outline with each chapter's status, then every read chapter in outline order.
 * Skipped chapters appear in the body marked as skipped. Unread chapters appear in the outline only.
 */
import { getEntries, type CourseState } from "./course-state";

const STATUS_TEXT = {
  read: "read",
  skipped: "skipped",
  pending: "not read yet",
} as const;

export function buildCourseMarkdown(state: CourseState): string {
  const entries = getEntries(state);
  const lines: string[] = [
    `# ${state.topic}`,
    "",
    `- Expertise level: ${state.expertise_level}`,
    `- Explanation style: ${state.explanation_style}`,
    "",
  ];

  if (state.prerequisites.length > 0) {
    lines.push("## Before you start", "");
    for (const item of state.prerequisites) lines.push(`- ${item}`);
    lines.push("");
  }

  lines.push("## Outline", "");
  entries.forEach((entry, index) => {
    const mark = entry.status === "read" ? "x" : " ";
    lines.push(`${index + 1}. [${mark}] ${entry.title} (${STATUS_TEXT[entry.status]})`);
  });
  lines.push("");

  entries.forEach((entry, index) => {
    if (entry.status === "pending") return;
    const heading = `## Chapter ${index + 1}: ${entry.title}`;
    if (entry.status === "skipped" || !entry.chapter) {
      lines.push(`${heading} (skipped)`, "", "_Skipped. Not read yet._", "");
      return;
    }
    const chapter = entry.chapter;
    lines.push(heading, "");
    if (chapter.learner_request) lines.push(`_You asked for: ${chapter.learner_request}_`, "");
    lines.push(chapter.technical_explanation.trim(), "");
    if (chapter.key_terms.length > 0) lines.push(`**Key terms:** ${chapter.key_terms.join(", ")}`, "");
    lines.push(`**Analogy:** ${chapter.mental_model_analogy.trim()}`, "");
  });

  return `${lines.join("\n").trimEnd()}\n`;
}

/** Download file name, built from the topic. */
export function courseMarkdownFileName(state: CourseState): string {
  const slug = state.topic
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "course"}.md`;
}
