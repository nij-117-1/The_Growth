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

/** A small seeded generator, so the same input always gives the same quiz. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

test("the plan asks two replies and two phrases by ear, then a sign and a word to read", () => {
  const quiz = buildQuiz(set, seeded(7));
  assert.deepEqual(
    quiz.map((question) => question.mode),
    ["hear", "hear", "hear", "hear", "see", "see"],
  );
  const texts = quiz.map((question) => question.line.text);
  assert.ok(quiz.slice(0, 2).every((question) => question.line.text.startsWith("r")));
  assert.ok(quiz.slice(2, 4).every((question) => question.line.text.startsWith("p")));
  assert.ok(quiz[4].line.text.startsWith("s"));
  assert.ok(quiz[5].line.text.startsWith("w"));
  assert.equal(new Set(texts).size, texts.length);
});

test("wrong choices come from the same group first", () => {
  const replies = lines("r", 6);
  const quiz = buildQuiz({ ...set, replies }, seeded(3));
  const replyQuestions = quiz.slice(0, 2);
  for (const question of replyQuestions) {
    const replyMeanings = replies.map((item) => item.meaning);
    const wrong = question.options.filter((option) => option !== question.line.meaning);
    assert.equal(wrong.length, 3);
    assert.ok(wrong.every((option) => replyMeanings.includes(option)), `wrong ${JSON.stringify(wrong)}`);
  }
});

test("meanings that differ only by case or spaces count as one", () => {
  const signs = [
    { text: "s0", reading: "", meaning: "Exit" },
    { text: "s1", reading: "", meaning: " exit " },
    { text: "s2", reading: "", meaning: "Toilets" },
  ];
  for (const question of buildQuiz({ ...set, signs }, seeded(11))) {
    const folded = question.options.map((option) => option.trim().toLowerCase());
    assert.equal(new Set(folded).size, folded.length, JSON.stringify(question.options));
  }
});

test("the same seed gives the same quiz", () => {
  const first = buildQuiz(set, seeded(42));
  const second = buildQuiz(set, seeded(42));
  assert.deepEqual(first, second);
});

test("a set where every meaning is the same still builds, with one option each", () => {
  const all = (group: typeof set.words) => group.map((item) => ({ ...item, meaning: "Same" }));
  const flat = { words: all(set.words), phrases: all(set.phrases), replies: all(set.replies), signs: all(set.signs), tip: "" };
  const quiz = buildQuiz(flat, seeded(5));
  assert.equal(quiz.length, 6);
  for (const question of quiz) assert.deepEqual(question.options, ["Same"]);
});
