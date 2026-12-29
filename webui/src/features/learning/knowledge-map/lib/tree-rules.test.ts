/**
 * Rules for the knowledge-map tree that node-ops.test.ts does not cover: tentative nodes, coverage,
 * de-duplicated additions, pruning AI suggestions, groups, drag offsets, and receiving rules.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addChildren, canReceive, clearOffsets, coverage, findNode, isTentative, mergeNodes, moveNode, newNode, pruneSuggestions, setGroup, shiftNodes } from "./node-ops";

function sampleTree() {
  const leaf = newNode("Leaf", { id: "leaf", notes: "leaf note" });
  const a = newNode("A", { id: "a", notes: "a note", subtopics: [leaf] });
  const b = newNode("B", { id: "b" });
  const suggestion = newNode("Idea", { id: "ai", origin: "ai" });
  return newNode("Root", { id: "root", subtopics: [a, b, suggestion] });
}

describe("isTentative", () => {
  const cases: Array<{ name: string; node: Parameters<typeof isTentative>[0]; expected: boolean }> = [
    { name: "AI suggestion with no notes", node: newNode("x", { origin: "ai" }), expected: true },
    { name: "imported point with only spaces in notes", node: newNode("x", { origin: "import", notes: "   " }), expected: true },
    { name: "AI suggestion with notes", node: newNode("x", { origin: "ai", notes: "mine" }), expected: false },
    { name: "pinned AI suggestion", node: newNode("x", { origin: "ai", pinned: true }), expected: false },
    { name: "learner's own point", node: newNode("x", { origin: "learner" }), expected: false },
  ];
  for (const { name, node, expected } of cases) {
    it(name, () => assert.equal(isTentative(node), expected));
  }
});

describe("coverage", () => {
  it("counts all points and those still to explore", () => {
    assert.deepEqual(coverage(sampleTree()), { total: 5, yours: 4, toExplore: 1 });
  });

  it("counts a lone root as the learner's own", () => {
    assert.deepEqual(coverage(newNode("Only")), { total: 1, yours: 1, toExplore: 0 });
  });
});

describe("addChildren", () => {
  it("adds only titles the parent does not already have, ignoring case and spaces", () => {
    const root = sampleTree();
    const next = addChildren(root, "root", [newNode("  IDEA "), newNode("New"), newNode("new")]);
    const titles = findNode(next, "root")?.subtopics.map((n) => n.title);
    assert.deepEqual(titles, ["A", "B", "Idea", "New"]);
  });

  it("returns the same tree when every child is a duplicate", () => {
    const root = sampleTree();
    assert.equal(addChildren(root, "root", [newNode("a"), newNode("IDEA")]), root);
  });

  it("returns the same tree when the parent does not exist", () => {
    const root = sampleTree();
    assert.equal(addChildren(root, "missing", [newNode("X")]), root);
  });
});

describe("pruneSuggestions", () => {
  it("drops untouched AI suggestions under the parent and keeps everything else", () => {
    const touchedSuggestion = newNode("Touched", { id: "t", origin: "ai", subtopics: [newNode("Mine", { id: "m" })] });
    const untouched = newNode("Untouched", { id: "u", origin: "ai" });
    const imported = newNode("Imported", { id: "i", origin: "import" });
    const root = newNode("R", { id: "r", subtopics: [touchedSuggestion, untouched, imported] });
    const titles = findNode(pruneSuggestions(root, "r"), "r")?.subtopics.map((n) => n.title);
    assert.deepEqual(titles, ["Touched", "Imported"]);
  });

  it("leaves the tree alone when the id is unknown", () => {
    const root = sampleTree();
    assert.equal(pruneSuggestions(root, "missing"), root);
  });
});

describe("setGroup", () => {
  it("puts the listed points in a group and takes them out again", () => {
    const grouped = setGroup(sampleTree(), new Set(["a", "leaf"]), "g1");
    assert.equal(findNode(grouped, "a")?.groupId, "g1");
    assert.equal(findNode(grouped, "leaf")?.groupId, "g1");
    assert.equal(findNode(grouped, "b")?.groupId, undefined);

    const ungrouped = setGroup(grouped, new Set(["leaf"]), undefined);
    assert.equal(findNode(ungrouped, "leaf")?.groupId, undefined);
    assert.equal(findNode(ungrouped, "a")?.groupId, "g1");
  });
});

describe("shiftNodes and clearOffsets", () => {
  it("drags a point by a rounded amount and accumulates over several drags", () => {
    const once = shiftNodes(sampleTree(), new Set(["a"]), 10.4, -3);
    assert.deepEqual(findNode(once, "a")?.offset, { x: 10, y: -3 });
    const twice = shiftNodes(once, new Set(["a"]), 1, 1);
    assert.deepEqual(findNode(twice, "a")?.offset, { x: 11, y: -2 });
  });

  it("moves a branch with its parent, so a listed child is not moved twice", () => {
    const shifted = shiftNodes(sampleTree(), new Set(["a", "leaf"]), 5, 5);
    assert.deepEqual(findNode(shifted, "a")?.offset, { x: 5, y: 5 });
    assert.equal(findNode(shifted, "leaf")?.offset, undefined);
  });

  it("clears every manual position", () => {
    const shifted = shiftNodes(sampleTree(), new Set(["a", "b"]), 4, 4);
    const cleared = clearOffsets(shifted);
    assert.equal(findNode(cleared, "a")?.offset, undefined);
    assert.equal(findNode(cleared, "b")?.offset, undefined);
  });
});

describe("moveNode and canReceive", () => {
  const root = shiftNodes(sampleTree(), new Set(["a"]), 3, 3);

  it("drops a drag offset when a point moves to a new place", () => {
    const moved = moveNode(root, "a", "b");
    assert.equal(findNode(moved, "a")?.offset, undefined);
  });

  const cases: Array<{ name: string; id: string; target: string; expected: boolean }> = [
    { name: "sibling", id: "a", target: "b", expected: true },
    { name: "itself", id: "a", target: "a", expected: false },
    { name: "its own child", id: "a", target: "leaf", expected: false },
    { name: "the root moving anywhere", id: "root", target: "a", expected: false },
    { name: "a missing target", id: "a", target: "missing", expected: false },
    { name: "a missing point", id: "missing", target: "b", expected: false },
  ];
  for (const { name, id, target, expected } of cases) {
    it(`canReceive: ${name}`, () => assert.equal(canReceive(root, id, target), expected));
  }
});

describe("mergeNodes pinning and limits", () => {
  it("keeps the crux mark when either merged point was pinned", () => {
    const root = sampleTree();
    const withPin = { ...root, subtopics: root.subtopics.map((n) => (n.id === "a" ? { ...n, pinned: true } : n)) };
    assert.equal(findNode(mergeNodes(withPin, "a", "b"), "b")?.pinned, true);
  });

  it("refuses a merge whose summaries would not fit, and changes nothing", () => {
    const root = sampleTree();
    assert.equal(mergeNodes(root, "a", "b", { notes: 20000, summary: 1 }), root);
  });
});
