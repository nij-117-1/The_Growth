/** A knowledge map, or one branch of it, as a Markdown outline. Pure. */
import { KIND_LABEL, type KnowledgeMap, type KnowledgeNode } from "../types";

function quoted(text: string, indent: string): string[] {
  return text
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => `${indent}  > ${line}`);
}

function lines(node: KnowledgeNode, depth: number, withSummary: boolean): string[] {
  const indent = "  ".repeat(depth);
  const tags = [
    node.pinned ? "crux" : "",
    node.kind !== "topic" ? KIND_LABEL[node.kind].toLowerCase() : "",
    node.origin === "ai" && !node.notes.trim() ? "AI suggestion" : "",
  ].filter(Boolean);
  return [
    `${indent}- ${node.title}${tags.length ? ` (${tags.join(", ")})` : ""}`,
    ...quoted(node.notes, indent),
    ...(withSummary && node.summary.trim() ? quoted(`Reference: ${node.summary}`, indent) : []),
    ...node.subtopics.flatMap((child) => lines(child, depth + 1, withSummary)),
  ];
}

export function branchToMarkdown(title: string, node: KnowledgeNode, withSummary = true): string {
  return [`# ${title}`, "", ...lines(node, 0, withSummary)].join("\n") + "\n";
}

export function mapToMarkdown(map: KnowledgeMap): string {
  return branchToMarkdown(map.subject, map.root);
}
