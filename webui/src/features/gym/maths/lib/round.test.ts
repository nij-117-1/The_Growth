import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeMaths } from "./progress";
import { checkRound, formatAnswer, nextQuestion, readRound, ROUND, startRound, type Round } from "./round";
import { parseAnswer, TOPICS } from "./topics";

const progress = normalizeMaths(null);
const start = () => startRound("round-0001", "divide", progress, [], 1) as Round;
const answer = (round: Round, right: boolean) => checkRound({ ...round, typed: right ? formatAnswer(round.question) : "-1" });

test("startRound builds the queue for each mode, and nothing when no review is waiting", () => {
  assert.equal(start().queue.length, ROUND);
  assert.equal(startRound("round-0001", "placement", progress, [], 1)?.queue.length, TOPICS.length);
  assert.equal(startRound("round-0001", "review", progress, [], 1), null);
});

test("a miss adds one similar question, which is not counted", () => {
  const missed = answer(start(), false);
  assert.equal(missed.queue.length, ROUND + 1);
  assert.equal(missed.missed.length, 1);
  const repeat = answer(nextQuestion(missed, 2) as Round, false);
  assert.equal(repeat.queue.length, ROUND + 1);
  assert.equal(repeat.answers.length, 1);
  assert.equal(repeat.missed.length, 1);
  assert.deepEqual(repeat.marks, [false, false]);
});

test("a right answer after a hint does not count, a wrong one does", () => {
  assert.equal(answer({ ...start(), hinted: true }, true).answers.length, 0);
  assert.equal(answer({ ...start(), hinted: true }, false).answers.length, 1);
});

test("checking twice changes nothing, and the last question ends the round", () => {
  const once = answer(start(), true);
  assert.equal(checkRound(once), once);
  assert.equal(nextQuestion({ ...once, index: ROUND - 1 }, 3), null);
});

test("formatAnswer gives fractions back as fractions", () => {
  assert.equal(formatAnswer({ answer: 0.625, unit: "fraction, like 3/4" }), "5/8");
  assert.equal(formatAnswer({ answer: 26.7, unit: "km" }), "26.7");
});

test("readRound accepts a stored round and rejects anything else", () => {
  assert.deepEqual(readRound(JSON.stringify(start())), JSON.parse(JSON.stringify(start())));
  for (const bad of [null, "", "nope", "{}", JSON.stringify({ ...start(), index: 99 }), JSON.stringify({ ...start(), mode: "x" })]) assert.equal(readRound(bad), null);
});

test("parseAnswer reads a comma as a decimal point unless it groups thousands", () => {
  assert.equal(parseAnswer("0,5"), 0.5);
  assert.equal(parseAnswer("2,25"), 2.25);
  assert.equal(parseAnswer("0,125"), 0.125);
  assert.equal(parseAnswer("1,200"), 1200);
  assert.equal(parseAnswer("1,200,000"), 1200000);
});
