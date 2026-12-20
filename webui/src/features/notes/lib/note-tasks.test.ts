// src/features/notes/lib/note-tasks.test.ts
/**
 * Tests for the to-do line helpers. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/notes/lib/note-tasks.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyTaskChecks, matchTaskLine, newTaskKey, parseNoteTasks, setTaskChecked, withTaskKey } from "./note-tasks";

test("matchTaskLine reads checkbox, text and key", () => {
  assert.deepEqual(matchTaskLine("- [ ] Call Sam tomorrow ^t-ab12cd"), {
    checked: false,
    text: "Call Sam tomorrow",
    key: "ab12cd",
    markerIndex: 2,
  });
  assert.equal(matchTaskLine("  1. [x] Done thing")?.checked, true);
  assert.equal(matchTaskLine("  1. [x] Done thing")?.markerIndex, 5);
});

test("matchTaskLine ignores empty or non-task lines", () => {
  assert.equal(matchTaskLine("- [ ] "), null);
  assert.equal(matchTaskLine("- [ ]"), null);
  assert.equal(matchTaskLine("- plain item"), null);
  assert.equal(matchTaskLine("[ ] no list marker"), null);
});

test("parseNoteTasks skips fenced code and reports 0-based lines", () => {
  const content = ["# Plan", "- [ ] one", "```", "- [ ] in code", "```", "- [x] two ^t-zz99zz"].join("\n");
  assert.deepEqual(parseNoteTasks(content), [
    { line: 1, checked: false, text: "one", key: null },
    { line: 5, checked: true, text: "two", key: "zz99zz" },
  ]);
});

test("setTaskChecked flips only the line with that key", () => {
  const content = "- [ ] a ^t-aaaa11\n- [ ] b ^t-bbbb22";
  assert.equal(setTaskChecked(content, "bbbb22", true), "- [ ] a ^t-aaaa11\n- [x] b ^t-bbbb22");
  assert.equal(setTaskChecked(content, "aaaa11", false), content);
  assert.equal(setTaskChecked(content, "nope00", true), null);
});

test("setTaskChecked keeps indentation and CRLF endings", () => {
  const content = "  - [ ] a ^t-aaaa11\r\n- [ ] b ^t-bbbb22\r\n";
  assert.equal(setTaskChecked(content, "aaaa11", true), "  - [x] a ^t-aaaa11\r\n- [ ] b ^t-bbbb22\r\n");
});

test("applyTaskChecks applies several changes and skips unknown keys", () => {
  const content = "- [ ] a ^t-aaaa11\n- [x] b ^t-bbbb22";
  const next = applyTaskChecks(content, [
    { key: "aaaa11", checked: true },
    { key: "bbbb22", checked: false },
    { key: "zzzz99", checked: true },
  ]);
  assert.equal(next, "- [x] a ^t-aaaa11\n- [ ] b ^t-bbbb22");
});

test("withTaskKey appends or replaces the key", () => {
  assert.equal(withTaskKey("- [ ] Buy milk  ", "abc123"), "- [ ] Buy milk ^t-abc123");
  assert.equal(withTaskKey("- [ ] Buy milk ^t-old111", "new222"), "- [ ] Buy milk ^t-new222");
});

test("newTaskKey avoids taken keys", () => {
  const values = [0, 0, 0, 0, 0, 0, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];
  let i = 0;
  const random = () => values[i++ % values.length];
  assert.equal(newTaskKey(new Set(["aaaaaa"]), random), "ssssss");
});
