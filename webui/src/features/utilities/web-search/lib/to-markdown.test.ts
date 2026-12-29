import { test } from "node:test";
import assert from "node:assert/strict";
import { resultsToMarkdown } from "./to-markdown";
import type { WebSearchResult } from "../types";

const hit = (title: string, url: string): WebSearchResult => ({ title, url, host: "example.com", snippet: "" });

test("happy path: results become a numbered list of links", () => {
  const md = resultsToMarkdown("green tea", [
    hit("Tea guide", "https://example.com/tea"),
    hit("Brewing", "https://example.org/brew"),
  ]);
  assert.equal(
    md,
    "Search: green tea\n\n1. [Tea guide](<https://example.com/tea>)\n2. [Brewing](<https://example.org/brew>)"
  );
});

test("boundary: square brackets in a title are escaped so the link stays intact", () => {
  const md = resultsToMarkdown("q", [hit("Notes [draft] ]", "https://example.com/n")]);
  assert.equal(md, "Search: q\n\n1. [Notes \\[draft\\] \\]](<https://example.com/n>)");
});

test("empty state: no results gives only the query heading", () => {
  assert.equal(resultsToMarkdown("nothing here", []), "Search: nothing here\n\n");
});
