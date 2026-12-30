import { test } from "node:test";
import assert from "node:assert/strict";
import type { Attempt } from "../../types";
import { excerpt, MIXER_EXERCISE_ID, recentMixes } from "./mixer-history";

function attempt(overrides: Partial<Attempt>): Attempt {
  return {
    id: "a",
    exerciseId: MIXER_EXERCISE_ID,
    app: "create",
    field: "",
    prompt: "Combine “kite” and “museum” into one new idea.",
    response: "A kite-shaped museum guide.",
    feedback: null,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    ...overrides,
  };
}

test("excerpt keeps short text and cuts long text with an ellipsis", () => {
  assert.equal(excerpt("  one   two\nthree  "), "one two three");
  const long = excerpt("word ".repeat(100), 20);
  assert.ok(long.endsWith("…"));
  assert.ok(long.length <= 20);
});

test("recentMixes keeps only Idea Mixer saves that have text", () => {
  const list = [
    attempt({ id: "mine" }),
    attempt({ id: "empty", response: "   " }),
    attempt({ id: "other", exerciseId: "create-idea-gym" }),
  ];
  assert.deepEqual(recentMixes(list).map((item) => item.id), ["mine"]);
});

test("recentMixes sorts newest first and limits the count", () => {
  const list = [
    attempt({ id: "old", updatedAt: "2026-12-01T10:00:00.000Z" }),
    attempt({ id: "new", updatedAt: "2026-12-20T10:00:00.000Z" }),
    attempt({ id: "mid", updatedAt: "2026-12-10T10:00:00.000Z" }),
  ];
  assert.deepEqual(recentMixes(list, 2).map((item) => item.id), ["new", "mid"]);
});

test("recentMixes does not change the list it is given", () => {
  const list = [attempt({ id: "old", updatedAt: "2026-12-01T10:00:00.000Z" }), attempt({ id: "new", updatedAt: "2026-12-20T10:00:00.000Z" })];
  recentMixes(list);
  assert.deepEqual(list.map((item) => item.id), ["old", "new"]);
});
