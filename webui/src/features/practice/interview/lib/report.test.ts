/**
 * Tests for the interview report builder, the summary saved on a profile, and the review line.
 * Run from webui/ with: node /tmp/opencode/run-test.cjs src/features/practice/interview/lib/report.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AnswerReviewResponse, InterviewSessionState, SessionHistoryEntry } from "../types";
import { buildInterviewReport, reviewSummary, toInterviewSummary, type InterviewReportData } from "./report";

const STARTED = "2026-02-01T09:00:00.000Z";

function entry(topic: string, score: number, question = `${topic} question ${score}`): SessionHistoryEntry {
  const review = {
    overall_score: score,
    weaknesses: [],
    missed_keywords: [],
    strengths: [],
    recommendation: "move_on",
  } as unknown as AnswerReviewResponse;
  return {
    question,
    answer: "A sample answer from a made-up candidate.",
    topic,
    question_type: "technical",
    difficulty: "medium",
    review,
  };
}

function state(overrides: Partial<InterviewSessionState> = {}): InterviewSessionState {
  return {
    setup: { max_questions: 5 } as InterviewSessionState["setup"],
    stage: "report",
    session_history: [],
    all_questions_asked: [],
    progress_state: {},
    latest_review: null,
    current_answer: "",
    current_question: null,
    performance_trend: "stable",
    questions_asked: 0,
    time_remaining_minutes: 0,
    progress_snapshot: null,
    started_at: STARTED,
    ...overrides,
  };
}

function report(overrides: Partial<InterviewReportData> = {}): InterviewReportData {
  return {
    overall_score: 6,
    average_score: 6,
    questions_answered: 2,
    max_questions: 5,
    performance_trend: "stable",
    strong_areas: [],
    weak_areas: [],
    topics_covered: [],
    topic_scores: {},
    type_scores: {},
    confidence_level: "medium",
    recommended_next_topics: [],
    history: [],
    started_at: STARTED,
    finished_at: "2026-02-01T10:00:00.000Z",
    ...overrides,
  };
}

test("buildInterviewReport with no answers reports zeros and not enough data", () => {
  const data = buildInterviewReport(state({ ended_at: "2026-02-01T09:30:00.000Z" }));
  assert.equal(data.overall_score, 0);
  assert.equal(data.average_score, 0);
  assert.equal(data.questions_answered, 0);
  assert.equal(data.max_questions, 5);
  assert.equal(data.confidence_level, "not enough data");
  assert.deepEqual(data.history, []);
  assert.equal(data.finished_at, "2026-02-01T09:30:00.000Z");
});

test("buildInterviewReport computes scores from the history, not from stale state", () => {
  const history = [entry("caching", 8), entry("sql", 4)];
  const data = buildInterviewReport(
    state({ session_history: history, progress_state: { overall_score: 1, questions_answered: 99 } }),
  );
  assert.equal(data.average_score, 6);
  assert.equal(data.overall_score, 6);
  assert.equal(data.questions_answered, 2);
  assert.deepEqual(data.strong_areas, ["caching"]);
  assert.deepEqual(data.weak_areas, ["sql"]);
  assert.deepEqual(data.recommended_next_topics, ["sql"]);
  assert.deepEqual(data.history, history);
});

test("buildInterviewReport takes the trend from the history when there are enough answers", () => {
  const history = [3, 3, 3, 8, 8, 8].map((score, i) => entry("t", score, `q${i}`));
  const data = buildInterviewReport(state({ session_history: history, performance_trend: "declining" }));
  assert.equal(data.performance_trend, "improving");
});

test("buildInterviewReport keeps the stored trend when there is no history", () => {
  const data = buildInterviewReport(state({ performance_trend: "declining" }));
  assert.equal(data.performance_trend, "declining");
});

test("buildInterviewReport finished_at falls back to now when the interview has no end time", () => {
  const before = Date.now();
  const data = buildInterviewReport(state());
  assert.ok(Date.parse(data.finished_at) >= before);
});

test("toInterviewSummary keeps the trend only from the minimum number of answers", () => {
  assert.equal(toInterviewSummary(report({ questions_answered: 5, performance_trend: "improving" }), STARTED).trend, null);
  assert.equal(toInterviewSummary(report({ questions_answered: 6, performance_trend: "improving" }), STARTED).trend, "improving");
});

test("toInterviewSummary uses the start time as the id and the finish time as finishedAt", () => {
  const summary = toInterviewSummary(report(), STARTED);
  assert.equal(summary.id, STARTED);
  assert.equal(summary.finishedAt, "2026-02-01T10:00:00.000Z");
  assert.equal(summary.questionsAnswered, 2);
  assert.equal(summary.maxQuestions, 5);
});

test("toInterviewSummary clamps scores into the 0 to 10 range", () => {
  const cases: [number, number][] = [
    [12, 10],
    [-3, 0],
    [7.5, 7.5],
  ];
  for (const [input, expected] of cases) {
    const summary = toInterviewSummary(
      report({ overall_score: input, history: [{ ...entry("t", 5), review: { ...entry("t", 5).review, overall_score: input } }] }),
      STARTED,
    );
    assert.equal(summary.overallScore, expected, `overall ${input}`);
    assert.equal(summary.log[0].score, expected, `log ${input}`);
  }
});

test("toInterviewSummary drops the candidate's answers and truncates long text", () => {
  const long = "x".repeat(3000);
  const summary = toInterviewSummary(
    report({
      strong_areas: Array.from({ length: 60 }, () => "y".repeat(300)),
      history: [{ ...entry("t", 4, long), answer: "private answer text" }],
    }),
    STARTED,
  );
  assert.equal(summary.strongAreas.length, 50);
  assert.equal(summary.strongAreas[0].length, 200);
  assert.equal(summary.log[0].question.length, 2000);
  assert.equal(JSON.stringify(summary).includes("private answer text"), false);
  assert.deepEqual(Object.keys(summary.log[0]).sort(), ["difficulty", "question", "score", "topic", "weaknesses"]);
});

test("reviewSummary shows the score to one decimal and the next step", () => {
  const review = { overall_score: 7.46, recommendation: "follow_up" } as unknown as AnswerReviewResponse;
  assert.equal(reviewSummary(review), "Overall 7.5/10 · next: follow_up");
});

test("reviewSummary leaves out the next step when there is none", () => {
  const review = { overall_score: 0, recommendation: "" } as unknown as AnswerReviewResponse;
  assert.equal(reviewSummary(review), "Overall 0.0/10");
});
