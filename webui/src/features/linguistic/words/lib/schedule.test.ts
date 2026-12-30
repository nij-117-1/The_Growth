import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { countWords, formatUntil, nextReviewLabel, orderForList, stageOf, wordStatus } from "./schedule";
import type { SavedWord } from "../types";

const now = new Date("2026-01-10T12:00:00Z");
const H = 3_600_000;

function word(id: string, box: number, dueMs: number): SavedWord {
  return {
    id,
    language: "Japanese",
    text: id,
    meaning: "m",
    source: "lesson",
    box,
    dueAt: new Date(now.getTime() + dueMs).toISOString(),
    timesAsked: 0,
    timesCorrect: 0,
    lastAskedAt: null,
    createdAt: now.toISOString(),
  };
}

describe("formatUntil", () => {
  test("reads wait times in plain words", () => {
    assert.equal(formatUntil(30_000), "in under a minute");
    assert.equal(formatUntil(5 * 60_000), "in 5 min");
    assert.equal(formatUntil(3 * H), "in 3 h");
    assert.equal(formatUntil(24 * H), "in 1 day");
    assert.equal(formatUntil(3 * 24 * H), "in 3 days");
  });
});

describe("wordStatus", () => {
  test("a word whose time has passed is due now", () => {
    assert.deepEqual(wordStatus(word("a", 0, -H), now), { due: true, label: "Due now" });
  });
  test("a future word says when it comes back", () => {
    assert.deepEqual(wordStatus(word("b", 2, 2 * H), now), { due: false, label: "in 2 h" });
  });
});

describe("nextReviewLabel", () => {
  test("gives the soonest future review, or null when none is scheduled", () => {
    const words = [word("a", 1, 5 * H), word("b", 1, 2 * H), word("c", 0, -H)];
    assert.equal(nextReviewLabel(words, now), "in 2 h");
    assert.equal(nextReviewLabel([word("d", 0, -H)], now), null);
  });
});

describe("countWords", () => {
  test("counts ready now, coming up, and well known (box 3 or more)", () => {
    const words = [word("a", 0, -H), word("b", 3, H), word("c", 5, 9 * H), word("d", 4, -2 * H)];
    assert.deepEqual(countWords(words, now), { readyNow: 2, comingUp: 2, wellKnown: 3 });
  });
});

describe("orderForList", () => {
  test("puts ready words first, most overdue first, then the soonest later review", () => {
    const words = [word("late", 1, 4 * H), word("ready-new", 0, -H), word("ready-old", 2, -5 * H), word("soon", 1, H)];
    assert.deepEqual(
      orderForList(words, now).map((item) => item.id),
      ["ready-old", "ready-new", "soon", "late"],
    );
  });
  test("does not change the input order", () => {
    const words = [word("x", 0, H), word("y", 0, -H)];
    orderForList(words, now);
    assert.deepEqual(words.map((item) => item.id), ["x", "y"]);
  });
});

describe("stageOf", () => {
  test("keeps the stage inside 0 to the strongest box", () => {
    assert.deepEqual(stageOf(word("a", 2, 0)), { stage: 2, of: 5 });
    assert.deepEqual(stageOf(word("b", 99, 0)), { stage: 5, of: 5 });
  });
});
