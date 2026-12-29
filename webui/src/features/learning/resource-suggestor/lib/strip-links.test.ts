// src/features/learning/resource-suggestor/lib/strip-links.test.ts
/** Tests for stripping links the model wrote that did not come from a search. Run through /tmp/opencode/run-test.cjs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { stripUnlistedLinks } from "./sources";

const LISTED = "https://course.example.org/ml";

test("text with no links comes back unchanged", () => {
  assert.equal(stripUnlistedLinks("Start with the basics, then practise."), "Start with the basics, then practise.");
  assert.equal(stripUnlistedLinks(""), "");
});

test("markdown links to unlisted addresses keep their label and lose the address", () => {
  const out = stripUnlistedLinks("Read [Deep Guide](https://made-up.example.net/guide) first.", [LISTED]);
  assert.equal(out, "Read Deep Guide first.");
});

test("markdown links to listed addresses stay exactly as written", () => {
  const text = "Take [ML Course](https://course.example.org/ml/) this week.";
  assert.equal(stripUnlistedLinks(text, [LISTED]), text);
});

const bareCases: Array<{ name: string; text: string; allowed: string[]; expected: string }> = [
  {
    name: "unlisted bare url is replaced and the sentence full stop is kept",
    text: "Visit https://made-up.example.net/guide.",
    allowed: [LISTED],
    expected: "Visit (link removed: not checked).",
  },
  {
    name: "listed bare url followed by a comma stays as written",
    text: "Go to https://course.example.org/ml, then continue.",
    allowed: [LISTED],
    expected: "Go to https://course.example.org/ml, then continue.",
  },
  {
    name: "listed url wrapped in angle brackets stays as written",
    text: "Link: <https://course.example.org/ml>",
    allowed: [LISTED],
    expected: "Link: <https://course.example.org/ml>",
  },
  {
    name: "www address that cannot be matched is removed (no scheme, so never in the search list)",
    text: "See www.made-up.example.net today",
    allowed: [LISTED],
    expected: "See (link removed: not checked) today",
  },
  {
    name: "with no allowed list, every bare url is removed",
    text: "Try https://course.example.org/ml",
    allowed: [],
    expected: "Try (link removed: not checked)",
  },
];

for (const c of bareCases) {
  test(`bare links: ${c.name}`, () => {
    assert.equal(stripUnlistedLinks(c.text, c.allowed), c.expected);
  });
}

test("a listed url matches even when the listed copy has a trailing slash and a fragment", () => {
  const text = "Use [Course](https://course.example.org/ml#week-1) and https://course.example.org/ml/";
  assert.equal(stripUnlistedLinks(text, ["https://course.example.org/ml/#top"]), text);
});

test("markdown link with a title attribute is judged by its url", () => {
  assert.equal(
    stripUnlistedLinks('See [Good](https://made-up.example.net "title") here', [LISTED]),
    "See Good here",
  );
});

test("a listed markdown link is not touched by the bare-url pass", () => {
  const text = `[Course](${LISTED})`;
  assert.equal(stripUnlistedLinks(text, [LISTED]), text);
});

test("mixed text keeps listed links and removes only the invented ones", () => {
  const text = `Start at [Course](${LISTED}), skip [Fake](https://invented.example.net/x) and https://invented.example.net/y.`;
  assert.equal(
    stripUnlistedLinks(text, [LISTED]),
    `Start at [Course](${LISTED}), skip Fake and (link removed: not checked).`,
  );
});
