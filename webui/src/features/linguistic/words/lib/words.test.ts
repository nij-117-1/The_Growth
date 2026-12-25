import assert from "node:assert/strict";
import { test } from "node:test";
import { addWords, answerWord, dueWords, readWords } from "./words";

const now = new Date("2026-01-01T00:00:00Z");
let n = 0;
const id = () => `w${++n}`;
const hola = { language: "Spanish", text: "Hola", meaning: "Hello", source: "lesson" as const };

test("adds once per language and text, and keeps history", () => {
  const first = addWords([], [hola], now, id);
  const again = addWords(first, [{ ...hola, text: " hola " }], now, id);
  assert.equal(again.length, 1);
  assert.equal(again[0].id, first[0].id);
});

test("a correct answer moves a word later, a miss brings it back", () => {
  const words = addWords([], [hola], now, id);
  const right = answerWord(words, words[0].id, true, now);
  assert.equal(right[0].box, 1);
  assert.equal(dueWords(right, "spanish", now).length, 0);
  const wrong = answerWord(right, words[0].id, false, now);
  assert.equal(wrong[0].box, 0);
  assert.equal(dueWords(wrong, "Spanish", now).length, 1);
});

test("damaged entries are dropped", () => {
  assert.equal(readWords([null, { id: "x" }]).length, 0);
  assert.equal(readWords("nope").length, 0);
});
