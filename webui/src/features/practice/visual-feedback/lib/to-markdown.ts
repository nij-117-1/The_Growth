// src/features/practice/visual-feedback/lib/to-markdown.ts
/**
 * Renders a critique as Markdown with "##" sections and "###" items, for layout="cards", copy and
 * download. Pure.
 */
import type { VisualFeedbackEntry } from "../types";
import { overallRating } from "./stats";

function bullets(items: string[]): string {
  return items.map((item) => `- ${item}`).join("\n");
}

/** What to do comes first; the evidence behind it follows. */
export function entryToMarkdown(entry: VisualFeedbackEntry): string {
  const overall = overallRating(entry);
  const parts: string[] = [];
  if (entry.sinceLast) parts.push(`## Since last time\n${entry.sinceLast}`);
  if (entry.fixes.length) parts.push(`## Fix next\n${entry.fixes.map((fix, i) => `${i + 1}. ${fix}`).join("\n")}`);
  if (entry.drill) parts.push(`## Drill for next session\n${entry.drill}`);
  if (entry.strengths.length) parts.push(`## What is working\n${bullets(entry.strengths)}`);
  if (entry.criteria.length) {
    const items = entry.criteria.map((c) => `### ${c.label}: ${c.rating}/5\n${c.observation}`).join("\n\n");
    const average = overall === null ? "" : `Average rating: ${(Math.round(overall * 10) / 10).toFixed(1)}/5\n\n`;
    parts.push(`## Ratings by criterion\n${average}${items}`);
  }
  parts.push(`## What I can see\n${entry.overall || "No description was returned."}`);
  if (entry.cannotTell) parts.push(`## What I can't tell from a photo\n${entry.cannotTell}`);
  return parts.join("\n\n");
}
