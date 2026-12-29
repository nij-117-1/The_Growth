import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeMarkdown, textOf, unwrapFence } from "./normalize";

test("textOf: trims a string and returns empty text for other types", () => {
  assert.equal(textOf("  # Title  \n"), "# Title");
  assert.equal(textOf(42), "");
  assert.equal(textOf(null), "");
  assert.equal(textOf(undefined), "");
  assert.equal(textOf(["x"]), "");
});

test("unwrapFence: removes a ```markdown fence around the whole answer", () => {
  assert.equal(unwrapFence("```markdown\n# Receipt\n| a | b |\n```"), "# Receipt\n| a | b |");
});

test("unwrapFence: accepts md, upper-case tags and CRLF line endings", () => {
  assert.equal(unwrapFence("```md\n- item\n```"), "- item");
  assert.equal(unwrapFence("```MARKDOWN\r\n- item\r\n```"), "- item");
});

test("unwrapFence: leaves text alone when the fence is not the whole answer", () => {
  const prose = "Here is the table:\n```markdown\n| a |\n```";
  assert.equal(unwrapFence(prose), prose);
});

test("unwrapFence: leaves other languages and plain Markdown alone", () => {
  const code = "```python\nprint(1)\n```";
  assert.equal(unwrapFence(code), code);
  assert.equal(unwrapFence("## Plain"), "## Plain");
});

test("normalizeMarkdown: returns the trimmed, unwrapped markdownOutput", () => {
  assert.equal(normalizeMarkdown({ markdownOutput: "```markdown\n## Menu\n```" }), "## Menu");
});

test("normalizeMarkdown: missing or wrongly typed fields become empty Markdown", () => {
  const cases: unknown[] = [null, undefined, "text", [], {}, { markdownOutput: 3 }, { markdownOutput: null }];
  for (const value of cases) {
    assert.equal(normalizeMarkdown(value), "", `input ${JSON.stringify(value)}`);
  }
});

test("normalizeMarkdown: whitespace-only output becomes empty", () => {
  assert.equal(normalizeMarkdown({ markdownOutput: "   \n " }), "");
});
