/**
 * Plain-Node checks for the tree edits and imports. Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/knowledge-map/lib/node-ops.test.ts')"
 */
import assert from "node:assert/strict";
import { addChildren, clearOffsets, coverage, findNode, mergeNodes, moveNode, newNode, pruneSuggestions, removeNode, setGroup, shiftNodes } from "./node-ops";
import { explanationBranch, markdownToNodes, topicBranch } from "./import-content";
import { branchToMarkdown } from "./outline";
import { KnowledgeNodeSchema } from "../types";

const leaf = newNode("Leaf", { id: "leaf", notes: "leaf note" });
const a = newNode("A", { id: "a", notes: "a note", subtopics: [leaf] });
const b = newNode("B", { id: "b" });
const ai = newNode("Idea", { id: "ai", origin: "ai" });
const root = newNode("Root", { id: "root", subtopics: [a, b, ai] });
const ids = (id: string, tree = root) => findNode(tree, id)?.subtopics.map((n) => n.id);

// Old stored nodes, without the new fields, still load.
const old = KnowledgeNodeSchema.parse({ id: "x", title: "Old", subtopics: [{ id: "y", title: "Child" }] });
assert.equal(old.origin, "learner");
assert.equal(old.subtopics[0].pinned, false);

// Move: allowed under a sibling; refused for the root, itself, its own branch, and its parent.
assert.deepEqual(ids("b", moveNode(root, "a", "b")), ["a"]);
assert.equal(moveNode(root, "root", "a"), root);
assert.equal(moveNode(root, "a", "a"), root);
assert.equal(moveNode(root, "a", "leaf"), root);
assert.equal(moveNode(root, "a", "root"), root);

// Merge: notes and branches move, and the source goes. Text that would not fit is refused.
const merged = mergeNodes(root, "a", "b");
assert.equal(findNode(merged, "a"), null);
assert.equal(findNode(merged, "b")?.notes, "a note");
assert.deepEqual(ids("b", merged), ["leaf"]);
assert.equal(mergeNodes(root, "a", "b", { notes: 3, summary: 6000 }), root);
assert.equal(mergeNodes(root, "a", "leaf"), root);

assert.equal(removeNode(root, "root"), root);
assert.equal(findNode(removeNode(root, "a"), "leaf"), null);

// Prune drops untouched AI suggestions only.
assert.deepEqual(ids("root", pruneSuggestions(root, "root")), ["a", "b"]);
const kept = newNode("R", { id: "r", subtopics: [newNode("Kept", { id: "k", origin: "ai", notes: "mine" })] });
assert.deepEqual(ids("r", pruneSuggestions(kept, "r")), ["k"]);

assert.deepEqual(coverage(root), { total: 5, yours: 4, toExplore: 1 });
assert.equal(addChildren(root, "root", [newNode("a "), newNode("New"), newNode("new")]).subtopics.length, 4);

// Imports: headings and lists become branches, code fences do not, long items are shortened.
const nodes = markdownToNodes("## One\ntext\n- first\n  - nested\n```\n# not a heading\n```\n## Two");
assert.deepEqual(nodes.map((n) => n.title), ["One", "Two"]);
assert.equal(nodes[0].subtopics[0].title, "first");
assert.equal(nodes[0].subtopics[0].subtopics[0].title, "nested");
assert.equal(nodes[0].origin, "import");
const long = markdownToNodes(`- **Spacing**: ${"practise over several days ".repeat(6)}`)[0];
assert.equal(long.title, "Spacing");
assert.ok(long.summary.length > 80);
assert.equal(explanationBranch("T", "short", "plain text").children.length, 0);
const topic = topicBranch({ title: "T", whyItMatters: "w", keyIdeas: ["k"], explanation: "e", workedExample: "", starterQuestion: "q?", tryToday: "" });
// Knowledge only: the "Think about" question and "Try it today" task are no longer imported.
assert.deepEqual(topic.children.map((n) => n.title), ["Key ideas", "Why it matters"]);

assert.match(branchToMarkdown("T", root), /- Idea \(AI suggestion\)/);
// Groups and dragging: only the listed points change, and a child of a dragged point is not moved twice.
const grouped = setGroup(root, new Set(["a", "b"]), "g");
assert.equal(findNode(grouped, "b")?.groupId, "g");
assert.equal(findNode(grouped, "leaf")?.groupId, undefined);
assert.equal(findNode(setGroup(grouped, new Set(["a"]), undefined), "a")?.groupId, undefined);
const shifted = shiftNodes(shiftNodes(root, new Set(["a", "leaf"]), 10, 5), new Set(["a"]), 1, 1);
assert.deepEqual(findNode(shifted, "a")?.offset, { x: 11, y: 6 });
assert.equal(findNode(shifted, "leaf")?.offset, undefined);
assert.equal(findNode(clearOffsets(shifted), "a")?.offset, undefined);

console.log("knowledge-map node-ops: all checks passed");
