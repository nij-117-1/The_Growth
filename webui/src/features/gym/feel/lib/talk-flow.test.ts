import test from "node:test";
import assert from "node:assert/strict";
import { canStart, startHint, turnProgress } from "./talk-flow";

test("a conversation can start only when the scene and the opening words both have text", () => {
  assert.equal(canStart("", ""), false, "both empty");
  assert.equal(canStart("My friend cancels.", "  "), false, "opening words blank");
  assert.equal(canStart("   ", "Hi"), false, "scene blank");
  assert.equal(canStart("My friend cancels.", "Hi"), true, "both filled");
});

test("the start hint names only what is missing, and is empty when nothing is", () => {
  assert.equal(startHint("", ""), "To start, add what it is about and your opening words.");
  assert.equal(startHint("Housework", " "), "To start, add your opening words.");
  assert.equal(startHint(" ", "Hi"), "To start, add what it is about.");
  assert.equal(startHint("Housework", "Hi"), "");
});

test("turn progress counts up to the limit and never past it", () => {
  assert.deepEqual(turnProgress(0, 8), { done: 0, limit: 8, full: false });
  assert.deepEqual(turnProgress(3, 8), { done: 3, limit: 8, full: false });
  assert.deepEqual(turnProgress(8, 8), { done: 8, limit: 8, full: true });
  assert.deepEqual(turnProgress(11, 8), { done: 8, limit: 8, full: true }, "over the limit is clamped");
  assert.deepEqual(turnProgress(-2, 8), { done: 0, limit: 8, full: false }, "negative is clamped");
});
