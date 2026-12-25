import assert from "node:assert/strict";
import { test } from "node:test";
import { createRng } from "../../think/lib/rng";
import { applyMaths, dueKinds, normalizeMaths, suggestedTopic } from "./progress";
import { isRight, makeQuestion, parseAnswer, TOPICS } from "./topics";

test("every topic and level makes a sound question", () => {
  for (const topic of TOPICS)
    for (const level of [1, 2, 3])
      for (let seed = 0; seed < 200; seed++) {
        const q = makeQuestion(createRng(seed), topic, level);
        assert.ok(Number.isFinite(q.answer) && q.answer >= 0 && q.prompt && q.steps.length, `${topic} ${level} ${seed}`);
        // A short decimal or a simple fraction can be typed exactly.
        assert.ok(topic === "fractions" || Math.abs(q.answer * 1000 - Math.round(q.answer * 1000)) < 1e-6, `${topic} ${level} ${seed}: ${q.answer}`);
      }
});

test("typed answers", () => {
  assert.equal(parseAnswer("1,200"), 1200);
  assert.equal(parseAnswer("25 %"), 25);
  assert.equal(parseAnswer("abc"), null);
  assert.ok(isRight("6/8", 0.75));
  assert.ok(!isRight("", 0));
});

test("misses come back, placement sets the start", () => {
  const now = new Date("2026-01-10T10:00:00Z");
  const start = normalizeMaths(null);
  const placed = applyMaths(start, TOPICS.map((topic) => ({ topic, level: 2, correct: topic === "addsub" })), now, true);
  assert.equal(placed.topics.addsub.level, 2);
  assert.equal(suggestedTopic(placed), "multiply");
  assert.ok(dueKinds(placed, now).some((kind) => kind.topic === "multiply"));
  const answered = applyMaths(placed, [{ topic: "multiply", level: 2, correct: true }], now, false);
  assert.ok(!dueKinds(answered, now).some((kind) => kind.topic === "multiply"));
});
