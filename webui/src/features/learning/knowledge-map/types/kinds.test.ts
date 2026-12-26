// src/features/learning/knowledge-map/types/kinds.test.ts
/**
 * Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/knowledge-map/types/kinds.test.ts')"
 *
 * Checks that retired kinds (task, project, question) from older maps still load as subtopics,
 * and that the knowledge kinds are kept as they are.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { KnowledgeNodeSchema, NODE_KINDS, ProposalSchema } from "./index";

function node(kind: unknown) {
  return KnowledgeNodeSchema.parse({ id: "n1", title: "Gradient descent", kind });
}

test("retired kinds load as a subtopic", () => {
  assert.equal(node("task").kind, "topic");
  assert.equal(node("project").kind, "topic");
  assert.equal(node("question").kind, "topic");
});

test("a missing kind is a subtopic", () => {
  assert.equal(node(undefined).kind, "topic");
});

test("knowledge kinds are kept", () => {
  for (const kind of ["explanation", "example", "note", "application", "tradeoff", "counterexample", "prerequisite"] as const) {
    assert.equal(node(kind).kind, kind);
  }
});

test("no action kinds are offered", () => {
  assert.equal((NODE_KINDS as readonly string[]).includes("task"), false);
  assert.equal((NODE_KINDS as readonly string[]).includes("project"), false);
  assert.equal((NODE_KINDS as readonly string[]).includes("question"), false);
});

test("a chat proposal with a retired kind still parses", () => {
  const parsed = ProposalSchema.parse({ title: "Practice set", kind: "task" });
  assert.equal(parsed.kind, "topic");
});

console.log("knowledge-map kinds: all checks passed");
