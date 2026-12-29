// src/features/learning/topic-suggestions/lib/handoffs.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { breakDownHref, dailyHref, paretoHref } from "./handoffs";

test("happy path: each tool link carries the topic name, encoded", () => {
  assert.equal(breakDownHref("Cell biology"), "/learn/topic-suggestions?tool=subtopics&topic=Cell%20biology");
  assert.equal(paretoHref("Cell biology"), "/learn/pareto-topics/new?field=Cell%20biology");
  assert.equal(dailyHref("Cell biology"), "/learn/topic-of-the-day?add=Cell%20biology");
});

test("special characters are encoded so they cannot change the query", () => {
  const topic = "R&D? = #1";
  assert.equal(breakDownHref(topic), "/learn/topic-suggestions?tool=subtopics&topic=R%26D%3F%20%3D%20%231");
  assert.equal(dailyHref(topic), "/learn/topic-of-the-day?add=R%26D%3F%20%3D%20%231");
});

test("whitespace is trimmed before encoding", () => {
  assert.equal(paretoHref("  Algebra  "), "/learn/pareto-topics/new?field=Algebra");
  assert.equal(dailyHref("  Algebra  "), "/learn/topic-of-the-day?add=Algebra");
});

test("boundary: long names are cut at 200 characters for subtopics and Pareto, 100 for daily", () => {
  const long = "a".repeat(250);
  assert.equal(breakDownHref(long).split("topic=")[1].length, 200);
  assert.equal(paretoHref(long).split("field=")[1].length, 200);
  assert.equal(dailyHref(long).split("add=")[1].length, 100);
});
