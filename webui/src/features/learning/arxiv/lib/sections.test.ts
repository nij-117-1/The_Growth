// src/features/learning/arxiv/lib/sections.test.ts
/** Run with: node /tmp/opencode/run-test.cjs src/features/learning/arxiv/lib/sections.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { htmlToPaperText } from "./html-text";
import { pickContext, splitIntoChunks } from "./sections";

const PARAGRAPH = "This sentence describes the training setup in some detail. ".repeat(12).trim(); // about 730 characters

test("splitIntoChunks: a long section whose paragraphs are separated by single newlines is split", () => {
  // htmlToPaperText puts one newline between paragraphs, so a long section is one run of single-newline lines.
  const body = Array.from({ length: 20 }, () => PARAGRAPH).join("\n");
  const chunks = splitIntoChunks(`## Experiments\n${body}`, 3000);
  assert.ok(chunks.length > 1, "a 14k-character section must not stay as one chunk");
  for (const chunk of chunks) {
    assert.ok(chunk.text.length <= 3000, `chunk is ${chunk.text.length} characters`);
    assert.equal(chunk.heading, "Experiments");
  }
});

test("splitIntoChunks: a paper converted from HTML keeps its long sections within the chunk limit", () => {
  const paragraphs = Array.from({ length: 30 }, () => `<p>${PARAGRAPH}</p>`).join("");
  const text = htmlToPaperText(`<article><h1>Title</h1><p>Abstract text.</p><h2>Method</h2>${paragraphs}</article>`);
  const chunks = splitIntoChunks(text);
  const method = chunks.filter((c) => c.heading === "Method");
  assert.ok(method.length > 1);
  assert.ok(method.every((c) => c.text.length <= 3000));
});

test("pickContext: a single long section that exceeds the budget is not dropped entirely", () => {
  // Models the real case: a 90k-character Results section with no blank lines inside it.
  const body = Array.from({ length: 120 }, () => PARAGRAPH).join("\n");
  const chunks = splitIntoChunks(`## Abstract\nShort abstract about the paper.\n## Results\n${body}`);
  const picked = pickContext(chunks, "what were the results of the experiments?", 60_000);
  assert.ok(picked.text.includes("### Results"), "the matching section should be sent, at least in part");
  assert.ok(picked.text.length <= 60_000);
});
