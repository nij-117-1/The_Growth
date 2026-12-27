/**
 * Plain-Node checks for the Markdown outline export. Run from webui/:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/knowledge-map/lib/outline.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { branchToMarkdown } from "./outline";
import { newNode } from "./node-ops";

test("happy path: branch renders as a nested outline with notes and tags", () => {
  const child = newNode("Leaf", { id: "leaf", notes: "a note", origin: "ai" });
  const root = newNode("Root", { id: "root", subtopics: [child] });
  const markdown = branchToMarkdown("Photosynthesis", root);

  assert.ok(markdown.startsWith("# Photosynthesis\n"));
  assert.match(markdown, /^- Root$/m);
  assert.match(markdown, /^ {2}- Leaf/m);
  assert.match(markdown, /^ {4}> a note$/m, "notes are quoted under their point");
});

test("empty state: a point with no notes and no subpoints is only its title", () => {
  const markdown = branchToMarkdown("Empty", newNode("Only", { id: "only" }));
  assert.equal(markdown, "# Empty\n\n- Only\n");
});

test("error path: an AI suggestion with no notes is labelled, so it is not read as the learner's own", () => {
  const suggestion = newNode("Idea", { id: "idea", origin: "ai" });
  const markdown = branchToMarkdown("Map", suggestion);
  assert.match(markdown, /- Idea \(AI suggestion\)/);
});
