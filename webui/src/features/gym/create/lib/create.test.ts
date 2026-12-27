import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMITS } from "../../types";
import { createExercises } from "../exercises";
import { addIdea, emptyRound, formatRound, formatTime, MAX_IDEAS, parseRound } from "./ideas";
import { cleanPair, DEFAULT_PAIR, MAX_WORD, pickPair, pickWord, WORDS } from "./mixer";

test("exercises have unique prefixed ids and enough starters", () => {
  assert.equal(new Set(createExercises.map((e) => e.id)).size, 6);
  for (const exercise of createExercises) {
    assert.match(exercise.id, /^create-[a-z-]+$/);
    assert.ok(exercise.starters.length >= 5, exercise.id);
  }
});

test("parseRound survives bad drafts", () => {
  assert.deepEqual(parseRound(""), emptyRound);
  assert.deepEqual(parseRound("null"), emptyRound);
  const round = parseRound(JSON.stringify({ step: "nope", ideas: ["a", 2], minutes: 7 }));
  assert.equal(round.step, "setup");
  assert.equal(round.minutes, 3);
  assert.deepEqual(round.ideas, ["a"]);
});

test("addIdea ignores blanks, repeats and overflow", () => {
  assert.deepEqual(addIdea(["a"], "  "), ["a"]);
  assert.deepEqual(addIdea(["a"], "A"), ["a"]);
  assert.deepEqual(addIdea(["a"], " b "), ["b", "a"]);
  const full = Array.from({ length: MAX_IDEAS }, (_, i) => String(i));
  assert.equal(addIdea(full, "new"), full);
});

test("formatRound keeps the best idea inside the limit", () => {
  const text = formatRound({ ideas: Array.from({ length: 100 }, (_, i) => `${i}`.repeat(100)), best: "keep me", improved: "" });
  assert.ok(text.startsWith("Best idea: keep me"));
  assert.ok(text.length <= LIMITS.response);
  assert.match(formatRound({ ideas: ["b", "a"], best: "a", improved: "" }), /- a\n- b$/);
});

test("formatTime", () => {
  assert.equal(formatTime(180_000), "3:00");
  assert.equal(formatTime(500), "0:01");
  assert.equal(formatTime(-5), "0:00");
});

test("mixer never repeats a word", () => {
  assert.ok(!DEFAULT_PAIR.includes(pickWord(DEFAULT_PAIR, () => 0)));
  const [a, b] = pickPair(DEFAULT_PAIR, () => 0.999);
  assert.notEqual(a, b);
  assert.ok(WORDS.includes(a) && WORDS.includes(b));
});

test("cleanPair keeps only usable AI pairs", () => {
  assert.deepEqual(cleanPair({ first: " kite ", second: "museum" }, DEFAULT_PAIR), ["kite", "museum"]);
  assert.equal(cleanPair({ first: "", second: "museum" }, DEFAULT_PAIR), null);
  assert.equal(cleanPair({ first: "kite", second: "Kite" }, DEFAULT_PAIR), null);
  assert.equal(cleanPair({ first: "umbrella", second: "tent" }, DEFAULT_PAIR), null);
  assert.equal(cleanPair({ first: "a".repeat(MAX_WORD + 1), second: "tent" }, DEFAULT_PAIR), null);
});
