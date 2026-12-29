import { test } from "node:test";
import assert from "node:assert/strict";
import { frontMatterAsCode, slugify } from "./preview";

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
