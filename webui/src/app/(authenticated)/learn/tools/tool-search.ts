// src/app/(authenticated)/learn/tools/tool-search.ts
/**
 * Pure search for the Learning tools finder. A query is split into words; a tool matches when its
 * title, description, and everyday keywords contain every word. No React here, so it can be tested.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import type { ToolSection } from "@/features/learning/lib/tool-section";

type Keywords = Readonly<Record<string, string | undefined>>;

export function searchTerms(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

export function toolMatches(tool: LearningTool, terms: readonly string[], keywords: Keywords): boolean {
  if (terms.length === 0) return true;
  const haystack = `${tool.title} ${tool.description} ${keywords[tool.href] ?? ""}`.toLowerCase();
  return terms.every((term) => haystack.includes(term));
}

/** With no terms, every section comes back unchanged. Empty groups are dropped when searching. */
export function filterSections(sections: readonly ToolSection[], terms: readonly string[], keywords: Keywords): ToolSection[] {
  if (terms.length === 0) return [...sections];
  return sections
    .map((section) => ({ ...section, tools: section.tools.filter((tool) => toolMatches(tool, terms, keywords)) }))
    .filter((section) => section.tools.length > 0);
}

export function countTools(sections: readonly ToolSection[]): number {
  return sections.reduce((total, section) => total + section.tools.length, 0);
}
