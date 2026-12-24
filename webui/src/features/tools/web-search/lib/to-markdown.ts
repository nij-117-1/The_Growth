import type { WebSearchResult } from "../types";

/** The result list as a numbered Markdown list, for pasting into notes. */
export function resultsToMarkdown(query: string, results: WebSearchResult[]): string {
  const items = results.map((r, i) => `${i + 1}. [${r.title.replace(/[[\]]/g, "\\$&")}](<${r.url}>)`);
  return `Search: ${query}\n\n${items.join("\n")}`;
}
