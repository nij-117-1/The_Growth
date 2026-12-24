import type { Roadmap, RoadmapSubtopic } from "../types";

/** The roadmap as a Markdown checklist, for notes, issues, or sharing. */
export function roadmapAsMarkdown(roadmap: Roadmap): string {
  const lines = [`# ${roadmap.subject}`, "", `${roadmap.start_level} to ${roadmap.target_level}`];
  const box = (done: boolean) => (done ? "[x]" : "[ ]");
  const walk = (nodes: RoadmapSubtopic[], depth: number) => {
    for (const node of nodes) {
      lines.push(`${"  ".repeat(depth)}- ${box(node.done)} ${node.title}`);
      walk(node.subtopics, depth + 1);
    }
  };
  roadmap.main_topics.forEach((point, index) => {
    lines.push("", `## ${index + 1}. ${point.title}${point.done ? " (done)" : ""}`);
    if (point.milestone) lines.push("", `Milestone: ${point.milestone}`);
    if (point.subtopics.length > 0) lines.push("");
    walk(point.subtopics, 0);
  });
  return lines.join("\n");
}
