import { test } from "node:test";
import assert from "node:assert/strict";
import { frontMatterAsCode, outlineFromMarkdown, slugify } from "./preview";

test("outline lists headings with their level, in order", () => {
  const items = outlineFromMarkdown("# Trip\n\nText\n\n## Train\n### Tickets\n## Packing");
  assert.deepEqual(items, [
    { index: 0, level: 1, text: "Trip" },
    { index: 1, level: 2, text: "Train" },
    { index: 2, level: 3, text: "Tickets" },
    { index: 3, level: 2, text: "Packing" },
  ]);
});

test("outline skips a '#' line inside a fenced code block", () => {
  const items = outlineFromMarkdown("# Real\n```sh\n# not a heading\n```\n~~~\n## also not\n~~~\n## Real two");
  assert.deepEqual(items.map((i) => i.text), ["Real", "Real two"]);
});

test("outline ignores front matter once it is shown as code", () => {
  const items = outlineFromMarkdown(frontMatterAsCode("---\ntitle: X\n# not a heading\n---\n# Body"));
  assert.deepEqual(items.map((i) => i.text), ["Body"]);
});

test("outline strips closing hashes and inline emphasis, code and links", () => {
  const items = outlineFromMarkdown("## Set up `npm` ##\n# **Bold** and [docs](https://x.test)\n# C#");
  assert.deepEqual(items.map((i) => i.text), ["Set up npm", "Bold and docs", "C#"]);
});

test("outline skips empty headings and accepts up to three spaces of indent", () => {
  const items = outlineFromMarkdown("#\n   ## Indented\n####### seven hashes\n#nospace");
  assert.deepEqual(items, [{ index: 0, level: 2, text: "Indented" }]);
});

test("outline is empty for a document with no headings", () => {
  assert.deepEqual(outlineFromMarkdown("Just a paragraph.\n- a list"), []);
});

test("happy path: leading front matter is shown as a yaml code block", () => {
  const input = "---\ntitle: Trip plan\ntags: travel\n---\n# Body";
  assert.equal(frontMatterAsCode(input), "```yaml\ntitle: Trip plan\ntags: travel\n```\n# Body");
});

test("front matter with a list value keeps its indented lines", () => {
  const input = "---\ntags:\n  - rail\n  - packing\n---\nText";
  assert.equal(frontMatterAsCode(input), "```yaml\ntags:\n  - rail\n  - packing\n```\nText");
});

test("CRLF line endings are kept inside the block", () => {
  const input = "---\r\ntitle: Notes\r\n---\r\nBody";
  assert.equal(frontMatterAsCode(input), "```yaml\ntitle: Notes\r\n```\r\nBody");
});

const UNCHANGED: Array<[string, string]> = [
  ["empty document", ""],
  ["plain text", "Just a sentence."],
  ["horizontal rule without a closing rule", "---\n# Title\nSome text\n"],
  ["front matter not at the start", "# Title\n---\ntitle: x\n---\n"],
  ["rule with a non-key line inside", "---\nThis is prose.\n---\nAfter"],
];

for (const [label, input] of UNCHANGED) {
  test(`unchanged: ${label}`, () => {
    assert.equal(frontMatterAsCode(input), input);
  });
}

test("empty state: an empty document stays empty", () => {
  assert.equal(frontMatterAsCode(""), "");
});

const SLUGS: Array<[string, string]> = [
  ["Set up & run", "set-up--run"],
  ["  Hello World  ", "hello-world"],
  ["Step 1: Install!", "step-1-install"],
  ["Café Résumé", "café-résumé"],
  ["snake_case-name", "snake_case-name"],
  ["a\tb", "a-b"],
  ["Section 2", "section-2"],
  ["", ""],
];

for (const [heading, expected] of SLUGS) {
  test(`slugify ${JSON.stringify(heading)} is ${JSON.stringify(expected)}`, () => {
    assert.equal(slugify(heading), expected);
  });
}

test("boundary: each space becomes its own hyphen, as on GitHub", () => {
  assert.equal(slugify("a  b"), "a--b");
});
