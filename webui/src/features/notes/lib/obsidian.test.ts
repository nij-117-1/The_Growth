/** Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/notes/lib/obsidian.test.ts')" */
import assert from "node:assert/strict";
import { frontmatterLines, prepareForReading, relinkMoved } from "./markdown-prep";
import { parseNoteMeta } from "./note-meta";
import { matchNote } from "./search";

const note = "---\ntags: [web, plan]\n---\n# Title\n![[My photo.png|300]] ![[Other]] `![[code.png]]` #extra";
assert.equal(frontmatterLines(note), 3);
assert.equal(frontmatterLines("---\n\ntext\n---"), 0, "a leading divider is not a settings block");
assert.equal(
  prepareForReading(note),
  "\n\n\n# Title\n![My photo.png](My%20photo.png) [[Other]] `![[code.png]]` #extra",
);
assert.deepEqual(parseNoteMeta(note).tags, ["web", "plan", "extra"]);
assert.deepEqual(parseNoteMeta("---\ntags:\n  - a\n  - b\n---\n").tags, ["a", "b"]);

const paths = ["A/Plan.md", "Index.md"];
const moved = new Map([["A/Plan.md", "B/Plan.md"]]);
assert.equal(relinkMoved("[[A/Plan|the plan]] [[Plan]]", paths, moved), "[[B/Plan|the plan]] [[Plan]]");

assert.ok(matchNote("Website plan.md", "We will launch the site", "plan launch"));
assert.equal(matchNote("Website plan.md", "We will launch", "plan budget"), null);
assert.equal(matchNote("Plan.md", "", "plan")?.rank, 0);

console.log("obsidian tests passed");
