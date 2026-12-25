import { test } from "node:test";
import assert from "node:assert/strict";
import { contextStats, isCovered, readCompression, transcriptOf, HISTORY_WINDOW } from "./compression";

const message = (id: number, role = id % 2 ? "assistant" : "user") => ({
  id: String(id),
  role,
  createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, id)),
  content: { format: 2, parts: [{ type: "text", text: `message ${id}` }] },
});
const compression = { summary: "s", upTo: message(3).createdAt.toISOString(), createdAt: "2026-01-02T00:00:00.000Z" };

test("reads only a well-formed compression", () => {
  assert.equal(readCompression(undefined), null);
  assert.equal(readCompression({ compression: null }), null);
  assert.equal(readCompression({ compression: { summary: 1 } }), null);
  assert.deepEqual(readCompression({ compression }), compression);
});

test("covers messages up to and including the cut", () => {
  assert.equal(isCovered(message(3), compression), true);
  assert.equal(isCovered(message(4), compression), false);
  assert.equal(isCovered(message(1), null), false);
});

test("counts new messages and only the window toward size", () => {
  const all = Array.from({ length: 30 }, (_, i) => message(i));
  assert.equal(contextStats(all, null).newMessages, 30);
  assert.equal(contextStats(all, compression).newMessages, 26);
  assert.equal(contextStats(all, null).approxTokens, contextStats(all.slice(-HISTORY_WINDOW), null).approxTokens);
});

test("transcript includes tool results and clips long ones", () => {
  const tool = {
    ...message(1),
    content: { parts: [{ type: "tool-invocation", toolInvocation: { toolName: "add", args: { a: 1 }, result: "x".repeat(5000) } }] },
  };
  const text = transcriptOf([message(0), tool]);
  assert.match(text, /^User: message 0\n\nAssistant: \[tool add\] input: \{"a":1\}/);
  assert.match(text, /\[cut\]$/);
});
