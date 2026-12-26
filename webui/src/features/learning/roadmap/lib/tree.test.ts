// src/features/learning/roadmap/lib/tree.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { markBranchDone } from "./tree";

const leaf = (id: string, done = false) => ({ id, title: id, done, subtopics: [] });

test("checking a main point checks every subpoint at any depth", () => {
  const point = {
    id: "p",
    title: "p",
    done: false,
    subtopics: [{ ...leaf("a"), subtopics: [leaf("a1"), leaf("a2")] }, leaf("b")],
  };
  const out = markBranchDone(point, true);
  assert.equal(out.done, true);
  assert.equal(out.subtopics[0].done, true);
  assert.equal(out.subtopics[0].subtopics[0].done, true);
  assert.equal(out.subtopics[0].subtopics[1].done, true);
  assert.equal(out.subtopics[1].done, true);
});

test("unchecking a point clears its whole branch", () => {
  const point = { id: "p", title: "p", done: true, subtopics: [leaf("a", true)] };
  const out = markBranchDone(point, false);
  assert.equal(out.done, false);
  assert.equal(out.subtopics[0].done, false);
});

test("the input is not mutated", () => {
  const point = { id: "p", title: "p", done: false, subtopics: [leaf("a")] };
  markBranchDone(point, true);
  assert.equal(point.done, false);
  assert.equal(point.subtopics[0].done, false);
});
