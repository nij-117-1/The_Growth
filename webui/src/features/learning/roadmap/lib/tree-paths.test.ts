// Tests for the path helpers in tree.ts: find, edit, remove, detach and re-insert, and walk the tree.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  detachAtPath,
  fillMissingChildren,
  findAtPath,
  flattenNodes,
  insertAtPath,
  mapAtPath,
  nodeDomId,
  removeAtPath,
  titlesAlongPath,
} from "./tree";

interface N {
  id: string;
  title: string;
  done: boolean;
  subtopics: N[];
}

const n = (id: string, subtopics: N[] = []): N => ({ id, title: `Title ${id}`, done: false, subtopics });

// a
// ├─ a1
// │  └─ a1x
// └─ a2
// b
const sample = (): N[] => [n("a", [n("a1", [n("a1x")]), n("a2")]), n("b")];

test("findAtPath returns the node at any depth and null for a bad path", () => {
  const topics = sample();
  const cases: Array<[string, string[], string | null]> = [
    ["top level", ["a"], "a"],
    ["middle level", ["a", "a1"], "a1"],
    ["deepest level", ["a", "a1", "a1x"], "a1x"],
    ["unknown id", ["a", "zz"], null],
    ["unknown top id", ["zz"], null],
    ["right id, wrong parent", ["b", "a1"], null],
    ["empty path", [], null],
  ];
  for (const [label, path, expected] of cases) {
    assert.equal(findAtPath(topics, path)?.id ?? null, expected, label);
  }
});

test("findAtPath returns null on an empty tree", () => {
  assert.equal(findAtPath([], ["a"]), null);
});

test("mapAtPath changes only the node at the path and keeps other branches as they were", () => {
  const topics = sample();
  const out = mapAtPath(topics, ["a", "a1"], (node) => ({ ...node, title: "Renamed" }));
  assert.equal(findAtPath(out, ["a", "a1"])?.title, "Renamed");
  assert.equal(findAtPath(out, ["a", "a2"])?.title, "Title a2");
  assert.equal(out[1], topics[1], "untouched sibling keeps its identity");
  assert.equal(topics[0].subtopics[0].title, "Title a1", "input is not mutated");
});

test("mapAtPath leaves the tree unchanged for an empty or unknown path", () => {
  assert.deepEqual(mapAtPath(sample(), [], (node) => ({ ...node, done: true })), sample());
  assert.deepEqual(mapAtPath(sample(), ["zz"], (node) => ({ ...node, done: true })), sample());
});

test("removeAtPath removes a top-level node and everything under it", () => {
  const out = removeAtPath(sample(), ["a"]);
  assert.deepEqual(out.map((node) => node.id), ["b"]);
});

test("removeAtPath removes a nested node and keeps its siblings", () => {
  const out = removeAtPath(sample(), ["a", "a1"]);
  assert.deepEqual(findAtPath(out, ["a"])?.subtopics.map((node) => node.id), ["a2"]);
});

test("removeAtPath is a no-op for an empty or unknown path", () => {
  assert.deepEqual(removeAtPath(sample(), []), sample());
  assert.deepEqual(removeAtPath(sample(), ["a", "zz"]), sample());
});

test("detachAtPath then insertAtPath puts a node back exactly where it was", () => {
  const cases: Array<[string, string[]]> = [
    ["top-level point", ["b"]],
    ["first subpoint", ["a", "a1"]],
    ["last subpoint", ["a", "a2"]],
    ["deepest point", ["a", "a1", "a1x"]],
  ];
  for (const [label, path] of cases) {
    const original = sample();
    const found = detachAtPath(original, path);
    assert.ok(found, `${label}: detach should find the node`);
    const restored = insertAtPath(found.nodes, found.detached);
    assert.deepEqual(restored, original, label);
  }
});

test("detachAtPath reports the parent path and the position of the node", () => {
  const found = detachAtPath(sample(), ["a", "a2"]);
  assert.ok(found);
  assert.deepEqual(found.detached.parentPath, ["a"]);
  assert.equal(found.detached.index, 1);
});

test("detachAtPath returns null for a path that does not exist", () => {
  assert.equal(detachAtPath(sample(), ["a", "zz"]), null);
});

test("insertAtPath clamps an index past the end to the end of the list", () => {
  const found = detachAtPath(sample(), ["a", "a1"]);
  assert.ok(found);
  const moved = { ...found.detached, index: 99 };
  const restored = insertAtPath(found.nodes, moved);
  assert.deepEqual(findAtPath(restored ?? [], ["a"])?.subtopics.map((node) => node.id), ["a2", "a1"]);
});

test("insertAtPath returns null when the parent has been removed", () => {
  const found = detachAtPath(sample(), ["a", "a1"]);
  assert.ok(found);
  const withoutParent = removeAtPath(found.nodes, ["a"]);
  assert.equal(insertAtPath(withoutParent, found.detached), null);
});

test("flattenNodes lists every node in reading order, at any depth", () => {
  assert.deepEqual(flattenNodes(sample()).map((node) => node.id), ["a", "a1", "a1x", "a2", "b"]);
});

test("flattenNodes returns an empty list for an empty tree (empty state)", () => {
  assert.deepEqual(flattenNodes([]), []);
});

test("titlesAlongPath returns the titles down to the node, and stops at a missing id", () => {
  const cases: Array<[string, string[], string[]]> = [
    ["full path", ["a", "a1", "a1x"], ["Title a", "Title a1", "Title a1x"]],
    ["partial path to a missing child", ["a", "zz"], ["Title a"]],
    ["empty path", [], []],
  ];
  for (const [label, path, expected] of cases) {
    assert.deepEqual(titlesAlongPath(sample(), path), expected, label);
  }
});

test("fillMissingChildren gives every node a subtopics array, at any depth", () => {
  const legacy = [{ id: "a", title: "A", done: false, subtopics: [{ id: "a1", title: "A1", done: true }] }] as unknown as N[];
  const filled = fillMissingChildren(legacy);
  assert.deepEqual(filled[0].subtopics[0].subtopics, []);
  assert.equal(filled[0].subtopics[0].done, true);
});

test("nodeDomId builds the list row id used for scrolling", () => {
  assert.equal(nodeDomId("abc-1"), "roadmap-node-abc-1");
});
