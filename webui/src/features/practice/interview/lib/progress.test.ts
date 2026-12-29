/**
 * Tests for the interview progress rules (topic averages, strong and weak areas, trend, confidence).
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/practice/interview/lib/progress.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { SessionHistoryEntry } from "../types";
import { computeProgress, TREND_MIN_ANSWERS } from "./progress";

function entry(topic: string, score: number, questionType = "technical", question = `${topic} ${score}`): SessionHistoryEntry {
  return {
    question,
    answer: "An answer written by the candidate.",
    topic,
    question_type: questionType,
    difficulty: "medium",
    review: { overall_score: score, weaknesses: [], missed_keywords: [] },
  } as unknown as SessionHistoryEntry;
}

test("computeProgress with no answers gives an empty profile and no trend", () => {
  const result = computeProgress([]);
  assert.equal(result.performance_trend, "stable");
  assert.equal(result.updated_profile.overall_score, 0);
  assert.equal(result.updated_profile.questions_answered, 0);
  assert.equal(result.updated_profile.confidence_level, "not enough data");
  assert.deepEqual(result.updated_profile.weak_areas, []);
});

test("computeProgress averages by topic and splits strong and weak areas", () => {
  const history = [entry("caching", 9), entry("caching", 8), entry("sql", 3), entry("testing", 6)];
  const profile = computeProgress(history).updated_profile;
  assert.deepEqual(profile.topic_scores, { caching: 8.5, sql: 3, testing: 6 });
  assert.deepEqual(profile.strong_areas, ["caching"]);
  assert.deepEqual(profile.weak_areas, ["sql"]);
  assert.deepEqual(profile.recommended_next_topics, ["sql"]);
  assert.equal(profile.questions_answered, 4);
});

test("computeProgress reports a rising trend when recent answers score higher", () => {
  const scores = [3, 3, 3, 8, 8, 8];
  assert.equal(computeProgress(scores.map((s, i) => entry("t", s, "technical", `q${i}`))).performance_trend, "improving");
});

test("computeProgress does not call a trend before enough answers", () => {
  const history = [entry("t", 2, "technical", "a"), entry("t", 9, "technical", "b")];
  assert.ok(history.length < TREND_MIN_ANSWERS);
  assert.equal(computeProgress(history).performance_trend, "stable");
});

test("computeProgress ignores a topic with a blank name", () => {
  const profile = computeProgress([entry("  ", 4), entry("sql", 7)]).updated_profile;
  assert.deepEqual(profile.topics_covered, ["sql"]);
});

test("computeProgress: a topic at exactly 7 is strong, just below is not", () => {
  const atSeven = computeProgress([entry("a", 7), entry("b", 6.9)]).updated_profile;
  assert.deepEqual(atSeven.strong_areas, ["a"]);
});

test("computeProgress: a topic at exactly 5 is not weak, just below is", () => {
  const profile = computeProgress([entry("a", 5), entry("b", 4.9)]).updated_profile;
  assert.deepEqual(profile.weak_areas, ["b"]);
  assert.deepEqual(profile.recommended_next_topics, ["b"]);
});

test("computeProgress sorts recommended topics weakest first", () => {
  const profile = computeProgress([entry("mid", 4), entry("low", 1), entry("ok", 6)]).updated_profile;
  assert.deepEqual(profile.recommended_next_topics, ["low", "mid"]);
});

const confidenceCases: [number, number, string][] = [
  // [answers, score each, expected confidence]
  [2, 9, "not enough data"],
  [3, 7, "high"],
  [3, 5, "medium"],
  [4, 4.9, "low"],
];

for (const [answers, score, expected] of confidenceCases) {
  test(`computeProgress confidence: ${answers} answers at ${score} is ${expected}`, () => {
    const history = Array.from({ length: answers }, (_, i) => entry("t", score, `q${i}`));
    assert.equal(computeProgress(history).updated_profile.confidence_level, expected);
  });
}

test("computeProgress reports a declining trend when recent answers score lower", () => {
  const history = [8, 8, 8, 3, 3, 3].map((s, i) => entry("t", s, `q${i}`));
  assert.equal(computeProgress(history).performance_trend, "declining");
});

test("computeProgress treats a change of exactly the margin as a trend", () => {
  const history = [5, 5, 5, 5.5, 5.5, 5.5].map((s, i) => entry("t", s, `q${i}`));
  assert.equal(computeProgress(history).performance_trend, "improving");
});
