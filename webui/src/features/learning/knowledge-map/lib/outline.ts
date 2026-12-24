/** A knowledge map as a Markdown outline, so the learner can take it elsewhere. Pure. */
import type { KnowledgeMap, KnowledgeNode } from "../types";

function lines(node: KnowledgeNode, depth: number): string[] {
  const indent = "  ".repeat(depth);
  const notes = node.notes
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => `${indent}  > ${line}`);
  return [`${indent}- ${node.title}`, ...notes, ...node.subtopics.flatMap((child) => lines(child, depth + 1))];
}

export function mapToMarkdown(map: KnowledgeMap): string {
  return [`# ${map.subject}`, "", ...lines(map.root, 0)].join("\n") + "\n";
}
