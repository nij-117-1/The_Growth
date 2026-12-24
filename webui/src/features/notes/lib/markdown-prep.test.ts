// src/features/notes/lib/markdown-prep.test.ts
/**
 * Tests for the note Markdown transforms. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/notes/lib/markdown-prep.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mapOutsideCode, nameError, prepareForReading, renameLinks, toggleTaskAtLine } from "./markdown-prep";
import { parseNoteMeta, rewriteWikilinks } from "./note-meta";

test("code is never transformed", () => {
  const src = "a `a` a\n```\na\n```\n~~~\na\n~~~";
  assert.equal(mapOutsideCode(src, (l) => l.replace(/a/g, "b")), "b `a` b\n```\na\n```\n~~~\na\n~~~");
  assert.equal(rewriteWikilinks("`[[x]]`"), "`[[x]]`");
});

test("reading view hides task keys and labels callouts", () => {
  assert.equal(prepareForReading("- [ ] Call ^t-ab12cd"), "- [ ] Call");
  assert.equal(prepareForReading("> [!NOTE]\n> hi"), "> **Note**\\\n> hi");
});

test("toggleTaskAtLine flips one box", () => {
  assert.equal(toggleTaskAtLine("x\n- [ ] a ^t-ab12cd", 1), "x\n- [x] a ^t-ab12cd");
  assert.equal(toggleTaskAtLine("> - [x] a", 0), "> - [ ] a");
  assert.equal(toggleTaskAtLine("plain", 0), null);
});

test("renameLinks follows the note and keeps labels", () => {
  const paths = ["a/Plan.md", "Other.md"];
  assert.equal(
    renameLinks("[[Plan|the plan]] [[a/Plan#Top]] [[Other]] `[[Plan]]`", paths, "a/Plan.md", "a/Roadmap.md"),
    "[[Roadmap|the plan]] [[a/Roadmap#Top]] [[Other]] `[[Plan]]`",
  );
});

test("headings carry their source line and skip code", () => {
  const meta = parseNoteMeta("```\n# no\n```\n## Yes");
  assert.deepEqual(meta.headings.map((h) => [h.text, h.line]), [["Yes", 3]]);
});

test("nameError explains bad names", () => {
  assert.equal(nameError("ok"), null);
  assert.ok(nameError("a/b"));
  assert.ok(nameError(" "));
});
