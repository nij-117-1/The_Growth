// Tests for the Learning tools finder search (tool-search.ts). Pure logic, no React.
// Run from webui/: node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/app/(authenticated)/learn/tools/tool-search.test.ts')"
import { test } from "node:test";
import assert from "node:assert/strict";
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import type { ToolSection } from "@/features/learning/lib/tool-section";
import { countTools, filterSections, searchTerms, toolMatches } from "./tool-search";

const icon = (() => null) as unknown as LearningTool["icon"];
const tool = (id: string, title: string, description: string, href = `/learn/${id}`): LearningTool => ({
  id,
  title,
  shortTitle: title,
  description,
  href,
  icon,
  accent: "",
});

const sections: ToolSection[] = [
  { id: "plan", label: "Plan", tools: [tool("roadmap", "Plan", "Long-term roadmaps and a daily plan")] },
  {
    id: "next",
    label: "What's Next",
    tools: [
      tool("trends", "Trends & Latest News", "Search the latest news on any topic"),
      tool("arxiv", "arXiv Papers", "Find research papers"),
    ],
  },
];
const keywords = { "/learn/trends": "news headlines" };

test("searchTerms lowercases, trims and splits on spaces", () => {
  assert.deepEqual(searchTerms("  Daily   PLAN "), ["daily", "plan"]);
  assert.deepEqual(searchTerms("   "), []);
});

test("a tool matches when every word is in its title, description or keywords", () => {
  const trends = sections[1].tools[0];
  assert.equal(toolMatches(trends, ["news"], keywords), true);
  assert.equal(toolMatches(trends, ["headlines"], keywords), true);
  assert.equal(toolMatches(trends, ["news", "papers"], keywords), false);
  assert.equal(toolMatches(trends, [], keywords), true);
});

test("filterSections keeps only matching tools and drops empty groups", () => {
  const found = filterSections(sections, ["news"], keywords);
  assert.deepEqual(found.map((section) => section.id), ["next"]);
  assert.deepEqual(found[0].tools.map((entry) => entry.id), ["trends"]);
});

test("with no terms, filterSections returns every section and tool", () => {
  const all = filterSections(sections, [], keywords);
  assert.equal(all.length, 2);
  assert.equal(countTools(all), 3);
});

test("a query with no match gives no sections", () => {
  assert.equal(filterSections(sections, ["zqxwvk"], keywords).length, 0);
  assert.equal(countTools(filterSections(sections, ["zqxwvk"], keywords)), 0);
});
