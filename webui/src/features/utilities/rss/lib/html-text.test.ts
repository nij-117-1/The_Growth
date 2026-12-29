/**
 * Tests for feed HTML to plain text: tags removed, paragraphs and list items kept apart,
 * hidden elements (scripts, forms, buttons) dropped, entities decoded once, and comments removed.
 * Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/utilities/rss/lib/html-text.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeEntities, htmlToText } from "./html-text";

test("plain text passes through unchanged", () => {
  assert.equal(htmlToText("Just words."), "Just words.");
});

test("empty and whitespace-only input give an empty string", () => {
  assert.equal(htmlToText(""), "");
  assert.equal(htmlToText("   \n\t  "), "");
});

test("inline tags are removed without adding spaces", () => {
  assert.equal(htmlToText("<b>Bold</b> and <i>italic</i>."), "Bold and italic.");
});

test("paragraphs are separated by a blank line", () => {
  assert.equal(htmlToText("<p>One.</p><p>Two.</p>"), "One.\n\nTwo.");
});

test("list items become bullet lines, each followed by a blank line", () => {
  // Closing </li> adds a paragraph break, so bullets are separated by a blank line.
  assert.equal(htmlToText("<ul><li>Apples</li><li>Pears</li></ul>"), "• Apples\n\n• Pears");
});

test("hidden elements and their contents are dropped", () => {
  const cases: Array<[string, string]> = [
    ["Before<script>alert(1)</script>After", "BeforeAfter"],
    ["Keep<style>p{color:red}</style>this", "Keepthis"],
    ["A<form><input>Type here</form>B", "AB"],
    ["Read<button>Share</button>more", "Readmore"],
    ["X<svg><text>icon</text></svg>Y", "XY"],
  ];
  for (const [html, text] of cases) assert.equal(htmlToText(html), text, html);
});

test("HTML comments are removed, including ones that hide tags", () => {
  assert.equal(htmlToText("Shown<!-- <p>hidden</p> -->here"), "Shownhere");
  assert.equal(htmlToText("Open <!-- never closed"), "Open");
});

test("entities are decoded once, so &amp;lt; becomes the text '&lt;', not '<'", () => {
  assert.equal(htmlToText("Tom &amp; Jerry &lt;3"), "Tom & Jerry <3");
  assert.equal(htmlToText("&amp;lt;"), "&lt;");
});

test("runs of spaces and tabs collapse to one space", () => {
  assert.equal(htmlToText("a    \t  b"), "a b");
});

test("three or more line breaks collapse to a blank line", () => {
  assert.equal(htmlToText("<p>a</p><br><br><br><p>b</p>"), "a\n\nb");
});

test("a stray '<' in text is kept when it does not start a tag", () => {
  assert.equal(htmlToText("1 < 2 and 3 > 2"), "1 < 2 and 3 > 2");
});

test("decodeEntities handles named, decimal, and hex references", () => {
  const cases: Array<[string, string]> = [
    ["&copy; 2026", "© 2026"],
    ["&#65;&#x42;", "AB"],
    ["&#x1F600;", "😀"],
    ["&hellip;", "…"],
  ];
  for (const [input, output] of cases) assert.equal(decodeEntities(input), output, input);
});

test("decodeEntities leaves unknown or out-of-range references as written", () => {
  assert.equal(decodeEntities("&notathing;"), "&notathing;");
  assert.equal(decodeEntities("&#x110000;"), "&#x110000;");
  assert.equal(decodeEntities("&#0;"), "&#0;");
});
