import { test } from "node:test";
import assert from "node:assert/strict";
import { buildQuiz } from "./quiz";
import type { Situation } from "./situation";

const lines = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => ({ text: `${prefix}${i}`, reading: "", meaning: `${prefix} meaning ${i}` }));

const set: Situation = {
  words: lines("w", 8),
  phrases: lines("p", 6),
  replies: lines("r", 4),
  signs: lines("s", 3),
  tip: "Bow.",
};

test("each question has four different choices including the answer", () => {
  const quiz = buildQuiz(set);
  assert.equal(quiz.length, 6);
  for (const question of quiz) {
    assert.equal(new Set(question.options).size, 4);
    assert.ok(question.options.includes(question.line.meaning));
  }
  assert.equal(new Set(quiz.map((question) => question.line.text)).size, 6);
});

test("a shared meaning is offered once", () => {
  const same = set.signs.map((item) => ({ ...item, meaning: "Exit" }));
  for (const question of buildQuiz({ ...set, signs: same })) {
    assert.equal(question.options.filter((option) => option === question.line.meaning).length, 1);
    assert.equal(new Set(question.options).size, question.options.length);
  }
});
