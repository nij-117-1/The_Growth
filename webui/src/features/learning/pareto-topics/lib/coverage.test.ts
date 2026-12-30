import { test } from "node:test";
import assert from "node:assert/strict";
import type { ParetoTopic } from "../types";
import { barSegments, coverageOf } from "./coverage";

function topic(title: string, workShare: number | null, kept = false): ParetoTopic {
  return { kept, title, why: "", keyIdeas: [], workShare };
}

test("coverageOf adds the shares and rounds them", () => {
  assert.equal(coverageOf([topic("a", 30), topic("b", 20.4)]), 50);
});

test("coverageOf is null when no topic has an estimate", () => {
  assert.equal(coverageOf([topic("a", null)]), null);
  assert.equal(coverageOf([]), null);
});

test("coverageOf caps the total at 100", () => {
  assert.equal(coverageOf([topic("a", 70), topic("b", 60)]), 100);
});

test("kept coverage is the coverage of the kept topics only", () => {
  const topics = [topic("a", 30, true), topic("b", 20, true), topic("c", 50, false)];
  assert.equal(coverageOf(topics.filter((item) => item.kept)), 50);
});

test("barSegments sizes each rated topic to its share of all estimates, so the bar fills", () => {
  const segments = barSegments([topic("a", 30, true), topic("b", 10), topic("c", 60)]);
  assert.deepEqual(
    segments.map((segment) => segment.title),
    ["a", "b", "c"],
  );
  assert.equal(segments[0]?.kept, true);
  assert.equal(segments[1]?.kept, false);
  const total = segments.reduce((sum, segment) => sum + segment.width, 0);
  assert.ok(Math.abs(total - 100) < 1e-9, `widths add to ${total}`);
  assert.ok(Math.abs((segments[0]?.width ?? 0) - 30) < 1e-9);
});

test("barSegments leaves out topics without an estimate", () => {
  const segments = barSegments([topic("a", null), topic("b", 40)]);
  assert.deepEqual(
    segments.map((segment) => segment.title),
    ["b"],
  );
  assert.equal(segments[0]?.width, 100);
});

test("barSegments is empty when there is nothing to show", () => {
  assert.deepEqual(barSegments([topic("a", null)]), []);
  assert.deepEqual(barSegments([topic("a", 0)]), []);
});
