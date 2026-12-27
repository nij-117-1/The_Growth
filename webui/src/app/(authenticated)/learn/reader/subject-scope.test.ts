/**
 * Tests for the Margin library filter by master subject. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/app/(authenticated)/learn/reader/subject-scope.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { docsInSubject } from "./subject-scope";

const docs = [
  { id: "a1", masterSubjectId: "math" },
  { id: "b1", masterSubjectId: "python" },
  { id: "legacy", masterSubjectId: null },
  { id: "orphan", masterSubjectId: null },
];

test("shows the documents tagged with the active subject", () => {
  const ids = docsInSubject(docs, { activeId: "math", legacyId: "math" }).map((d) => d.id);
  assert.deepEqual(ids, ["a1", "legacy", "orphan"]);
});

test("a document saved under one subject does not show under another", () => {
  const ids = docsInSubject(docs, { activeId: "python", legacyId: "math" }).map((d) => d.id);
  assert.deepEqual(ids, ["b1"]);
});

test("empty state: no active subject shows nothing, and an empty library gives an empty list", () => {
  assert.deepEqual(docsInSubject(docs, { activeId: null, legacyId: "math" }), []);
  assert.deepEqual(docsInSubject([], { activeId: "math", legacyId: "math" }), []);
});

test("error path: an untagged document with no oldest subject is hidden from every subject", () => {
  assert.deepEqual(docsInSubject([{ id: "orphan", masterSubjectId: null }], { activeId: "math", legacyId: null }), []);
  const ids = docsInSubject(docs, { activeId: "python", legacyId: null }).map((d) => d.id);
  assert.deepEqual(ids, ["b1"]);
});
