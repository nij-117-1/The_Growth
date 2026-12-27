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
