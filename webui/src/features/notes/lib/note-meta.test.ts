// src/features/notes/lib/note-meta.test.ts
/** Pure Markdown metadata: title, headings, tags, wikilinks and relative paths. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { dirOf, parseNoteMeta, relativeFrom, resolveLink, resolveRelative, slugify, stripCode } from "./note-meta";

test("parseNoteMeta reads the first H1 as the title and lists headings", () => {
  const meta = parseNoteMeta("## Early\n# Project Plan\n### Deep one ###\n");
  assert.equal(meta.title, "Project Plan");
  assert.deepEqual(
    meta.headings.map((h) => [h.level, h.text, h.slug, h.line]),
    [
      [2, "Early", "early", 0],
      [1, "Project Plan", "project-plan", 1],
      [3, "Deep one", "deep-one", 2],
    ],
  );
});

test("parseNoteMeta on an empty or heading-less note", () => {
  assert.deepEqual(parseNoteMeta(""), { title: "", links: [], tags: [], headings: [] });
  assert.equal(parseNoteMeta("Just some text, no heading.").title, "");
});

test("parseNoteMeta ignores links and tags inside code", () => {
  const meta = parseNoteMeta("See [[Real]] and `[[Fake]]`.\n```\n[[AlsoFake]] #nope\n```\n#real-tag");
  assert.deepEqual(meta.links, ["Real"]);
  assert.deepEqual(meta.tags, ["real-tag"]);
});

test("parseNoteMeta reads wikilink targets without label or anchor", () => {
  const meta = parseNoteMeta("[[Project Plan|plan]] [[Ideas#Later]] [[ ]] [[Solo]]");
  assert.deepEqual(meta.links, ["Project Plan", "Ideas", "Solo"]);
});

test("parseNoteMeta tags: body hashtags, numbers and frontmatter forms", () => {
  const cases: [string, string[]][] = [
    ["#alpha and #beta/gamma", ["alpha", "beta/gamma"]],
    ["issue #123 is not a tag", []],
    ["---\ntags: [web, plan]\n---\n#web", ["web", "plan"]],
    ["---\ntags: a, b\n---\n", ["a", "b"]],
    ['---\ntags:\n  - "x"\n  - #y\n---\n', ["x", "y"]],
  ];
  for (const [input, expected] of cases) {
    assert.deepEqual(parseNoteMeta(input).tags, expected, JSON.stringify(input));
  }
});

test("slugify keeps letters and digits, drops punctuation", () => {
  const cases: [string, string][] = [
    ["Hello World", "hello-world"],
    ["  Café & Tea! ", "café-tea"],
    ["Step 2: Plan", "step-2-plan"],
    ["", ""],
  ];
  for (const [input, expected] of cases) assert.equal(slugify(input), expected, input);
});

test("stripCode blanks fenced blocks but keeps line count", () => {
  const source = "a\n```js\nx\ny\n```\nb `inline` c";
  const out = stripCode(source);
  assert.equal(out.split("\n").length, source.split("\n").length);
  assert.ok(!out.includes("x") && !out.includes("inline"));
  assert.ok(out.includes("b") && out.includes("c"));
});

test("resolveLink matches by file name, then by path, shortest first", () => {
  const paths = ["Work/Plan.md", "Plan.md", "Home/Index.md", "Work/Plan Two.md"];
  assert.equal(resolveLink("plan", paths), "Plan.md");
  assert.equal(resolveLink("Work/Plan", paths), "Work/Plan.md");
  assert.equal(resolveLink("  INDEX ", paths), "Home/Index.md");
  assert.equal(resolveLink("Missing", paths), null);
  assert.equal(resolveLink("   ", paths), null);
  assert.equal(resolveLink("anything", []), null);
});

test("resolveRelative joins folders and refuses to climb above the root", () => {
  const cases: [string, string, string | null][] = [
    ["Projects", "../assets/a.png", "assets/a.png"],
    ["", "img/a.png", "img/a.png"],
    ["A/B", "./c.md", "A/B/c.md"],
    ["A", "../../x", null],
    ["", "../x", null],
  ];
  for (const [from, rel, expected] of cases) {
    assert.equal(resolveRelative(from, rel), expected, `${from} + ${rel}`);
  }
});

test("relativeFrom gives the path as seen from a folder", () => {
  const cases: [string, string, string][] = [
    ["", "A/B.md", "A/B.md"],
    ["A", "A/B.md", "B.md"],
    ["A/C", "A/B.md", "../B.md"],
    ["X", "Y/Z.md", "../Y/Z.md"],
  ];
  for (const [from, target, expected] of cases) {
    assert.equal(relativeFrom(from, target), expected, `${from} -> ${target}`);
  }
});

test("dirOf returns the folder part of a note path", () => {
  assert.equal(dirOf("Projects/Plan.md"), "Projects");
  assert.equal(dirOf("A/B/C.md"), "A/B");
  assert.equal(dirOf("Plan.md"), "");
});
