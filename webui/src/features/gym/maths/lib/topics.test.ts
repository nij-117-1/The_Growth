import assert from "node:assert/strict";
import { test } from "node:test";
import { createRng } from "../../think/lib/rng";
import { isRight, makeQuestion, parseAnswer, TOPIC_INFO, TOPICS } from "./topics";

test("every topic has a title and a blurb for the track", () => {
  for (const topic of TOPICS) {
    assert.ok(TOPIC_INFO[topic].title.length > 0, topic);
    assert.ok(TOPIC_INFO[topic].blurb.length > 0, topic);
  }
});

test("the same seed always makes the same question", () => {
  for (const topic of TOPICS)
    for (const level of [1, 2, 3]) {
      const a = makeQuestion(createRng(42), topic, level);
      const b = makeQuestion(createRng(42), topic, level);
      assert.deepEqual(a, b, `${topic} ${level}`);
      assert.equal(a.topic, topic);
      assert.equal(a.level, level);
    }
});

test("questions vary across seeds, so a round is not the same question twice", () => {
  for (const topic of TOPICS) {
    const questions = new Set<string>();
    for (let seed = 0; seed < 50; seed++) {
      const q = makeQuestion(createRng(seed), topic, 2);
      questions.add(JSON.stringify([q.prompt, q.answer, q.data]));
    }
    assert.ok(questions.size > 1, topic);
  }
});

test("parseAnswer reads typed numbers", () => {
  const cases: [string, number][] = [
    ["1,200", 1200],
    ["25 %", 25],
    ["25%", 25],
    ["0.5", 0.5],
    [".5", 0.5],
    ["-3", -3],
    ["−3", -3],
    ["3/4", 0.75],
    ["6/8", 0.75],
    ["0", 0],
  ];
  for (const [text, value] of cases) assert.equal(parseAnswer(text), value, JSON.stringify(text));
});

test("parseAnswer refuses text that is not a number", () => {
  const cases = ["", "   ", "abc", "1/0", "3/0", "1/0x", "1.2.3", "12abc", "%", "1/2/3", "--4"];
  for (const text of cases) assert.equal(parseAnswer(text), null, JSON.stringify(text));
});

test("isRight accepts the exact answer and rejects a wrong or empty one", () => {
  assert.ok(isRight("6/8", 0.75));
  assert.ok(isRight("0.75", 0.75));
  assert.ok(isRight("13.3", 13.3));
  assert.ok(!isRight("13.4", 13.3));
  assert.ok(!isRight("", 0));
  assert.ok(!isRight("abc", 0));
});
