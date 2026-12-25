/**
 * Tests for asking about a PDF. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/reader/lib/ask.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { askedPages, chapterAt, CONTEXT_CHARS, linkCitations, pickPages, rankPages, type Heading, type PageText } from "./ask";

const filler = "lorem ipsum dolor sit amet ".repeat(120);
const book: PageText[] = Array.from({ length: 3000 }, (_, i) => ({
  page: i + 1,
  text: i + 1 === 412 ? `Recursion is when a function calls itself. ${filler}` : filler,
}));

test("finds the page that talks about the term", () => {
  assert.equal(rankPages(book, "Where is recursion explained?")[0], 412);
});

test("a huge book is cut down to the budget and keeps the match", () => {
  const picked = pickPages(book, "recursion", false);
  assert.deepEqual(picked.map((p) => p.page), [412]);
  const vague = pickPages(book, "summarise", false);
  assert.ok(vague.length > 1 && vague.reduce((sum, p) => sum + p.text.length, 0) <= CONTEXT_CHARS);
});

test("a short range is sent whole, and empty pages are skipped", () => {
  const picked = pickPages([{ page: 1, text: "a" }, { page: 2, text: " " }, { page: 3, text: "b" }], "x", true);
  assert.deepEqual(picked.map((p) => p.page), [1, 3]);
});

test("a long chapter keeps its opening pages with the matches", () => {
  const picked = pickPages(book.slice(399, 440), "recursion", true);
  assert.deepEqual(picked.map((p) => p.page), [400, 401, 412]);
});

test("chapterAt uses the sub-entry inside a long part", () => {
  const outline: Heading[] = [
    { title: "Part 1", depth: 0, page: 1 },
    { title: "Ch 1", depth: 1, page: 3 },
    { title: "Ch 2", depth: 1, page: 40 },
    { title: "Appendix", depth: 0, page: 200 },
  ];
  assert.deepEqual(chapterAt(outline, 10, 220), { title: "Ch 1", from: 3, to: 39 });
  assert.deepEqual(chapterAt(outline, 210, 220), { title: "Appendix", from: 200, to: 220 });
  assert.equal(chapterAt([], 1, 10), null);
});

test("word forms, split words and unspaced scripts still match", () => {
  const pages = [{ page: 1, text: "he died while running and stopped the recur- sion" }, { page: 2, text: "本章介绍递归函数" }];
  for (const query of ["die", "dying", "run", "stop", "recursion"]) assert.deepEqual(rankPages(pages, query), [1], query);
  assert.deepEqual(rankPages(pages, "什么是递归"), [2]);
});

test("page numbers named in a question are read first", () => {
  assert.deepEqual(askedPages("What is on page 1412?", 2000), [1412]);
  assert.deepEqual(askedPages("compare pp. 10-12", 2000), [10, 11, 12]);
  assert.deepEqual(askedPages("page 5000 and 3 steps", 2000), []);
  assert.ok(pickPages(book, "What is on page 1412?", false, [1412]).some((p) => p.page === 1412));
});

test("citations become page links", () => {
  assert.equal(linkCitations("See [p. 12]."), "See [p. 12](#page-12).");
  assert.equal(linkCitations("[pp. 3-5, 9]"), "[p. 3-5](#page-3), [9](#page-9)");
  assert.equal(linkCitations("[1] and [p. 2](#page-2)"), "[1] and [p. 2](#page-2)");
});
