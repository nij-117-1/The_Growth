/**
 * Tests for the saved jokes file parser. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/joke-coach/lib/saved-rules.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSavedJokesFile } from "./saved-rules";

test("parseSavedJokesFile: blank is an empty list", () => {
  assert.deepEqual(parseSavedJokesFile(""), []);
  assert.deepEqual(parseSavedJokesFile("  \n"), []);
});

test("parseSavedJokesFile: valid file returns its jokes", () => {
  const jokes = [{ id: "j1", owner: "alice" }];
  assert.deepEqual(parseSavedJokesFile(JSON.stringify({ jokes })), jokes);
});

test("parseSavedJokesFile: damaged JSON throws, so it is never overwritten", () => {
  assert.throws(() => parseSavedJokesFile("{not json"), /damaged/);
});

test("parseSavedJokesFile: wrong shape throws", () => {
  assert.throws(() => parseSavedJokesFile(JSON.stringify({ items: [] })), /unexpected shape/);
});

console.log("saved-rules.test.ts: all checks passed");
