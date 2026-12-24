/**
 * Tests for the Brain Dump to Markdown conversion. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(),{alias:{'@':process.cwd()+'/src'}})('./src/features/notes/lib/brain-dump-convert.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { noteFileName, toMarkdownNote } from "./brain-dump-convert";

test("untitled note is named after its first line and keeps the body and #tags", () => {
  assert.deepEqual(toMarkdownNote({ title: "", body: "Call the bank #admin\nabout the card" }), {
    name: "Call the bank #admin",
    content: "Call the bank #admin\nabout the card\n",
  });
});

test("a title that fits the file name is not repeated in the text", () => {
  assert.deepEqual(toMarkdownNote({ title: "Ideas", body: "one" }), { name: "Ideas", content: "one\n" });
});

test("a title the file name cannot hold becomes a heading", () => {
  assert.deepEqual(toMarkdownNote({ title: "A/B: which? #work", body: "text" }), {
    name: "A B which #work",
    content: "# A/B: which? #work\n\ntext\n",
  });
  assert.equal(toMarkdownNote({ title: "x".repeat(200), body: "" }).content, `# ${"x".repeat(200)}\n`);
});

test("file names are safe and short", () => {
  assert.equal(noteFileName(".. # Hidden [[link]]"), "Hidden link");
  assert.equal(noteFileName("???"), "Untitled note");
  assert.equal(noteFileName("a".repeat(300)).length, 60);
  assert.ok(encodeURIComponent(noteFileName("नमस्ते ".repeat(30))).length <= 160);
  assert.ok(noteFileName("😀".repeat(100)).isWellFormed());
});
