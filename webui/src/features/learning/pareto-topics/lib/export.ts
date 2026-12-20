// src/features/learning/pareto-topics/lib/export.ts
/** Markdown of a list's kept topics, for copying or downloading. Pure and client-safe. */
import { formSummary } from "../options";
import type { ParetoList } from "../types";

export function keptTopicsMarkdown(list: ParetoList): string {
  const blocks: string[] = [`# ${list.form.field}`, formSummary(list.form)];

  for (const topic of list.result.topics.filter((item) => item.kept)) {
    const parts = [`## ${topic.title.trim() || "Topic"}`];
    if (topic.workShare !== null) parts.push(`About ${topic.workShare}% of day-to-day work (rough estimate).`);
    if (topic.why.trim() !== "") parts.push(topic.why.trim());
    if (topic.keyIdeas.length > 0) {
      parts.push(`Key ideas:\n${topic.keyIdeas.map((idea) => `- ${idea}`).join("\n")}`);
    }
    blocks.push(parts.join("\n\n"));
  }

  blocks.push("Topics from 80/20 Topics. The work shares are rough estimates.");
  return `${blocks.join("\n\n")}\n`;
}

/** A safe file name for the download, such as "data-analysis-kept-topics.md". */
export function keptTopicsFileName(list: ParetoList): string {
  const slug = list.form.field
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "topics"}-kept-topics.md`;
}
