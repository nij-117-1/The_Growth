// src/features/learning/pareto-topics/lib/pareto-rules.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ParetoTopic } from "../types";
import { coverageOf } from "./coverage";
import { keptCount, mergeKept } from "./kept";
import { requireText } from "./validate";

function topic(title: string, kept: boolean, workShare: number | null = null): ParetoTopic {
  return { kept, title, why: "", keyIdeas: [], workShare };
}

test("happy path: a regenerated batch keeps ticked topics and drops unticked ones", () => {
  const previous = [topic("SQL", true), topic("Charts", false), topic("Statistics", true)];
  const generated = [topic("sql", false), topic("Dashboards", false)];

  const merged = mergeKept(previous, generated, (item) => item.title.toLowerCase());

  assert.deepEqual(
    merged.map((item) => [item.title, item.kept]),
    [
      ["SQL", true],
      ["Statistics", true],
      ["Dashboards", false],
    ],
  );
  assert.equal(keptCount(merged), 2);
});

test("empty state: nothing kept and no new topics gives an empty list and a zero count", () => {
  assert.deepEqual(mergeKept([], [], (item: ParetoTopic) => item.title), []);
  assert.equal(keptCount([]), 0);
});

test("coverage adds the rough shares, caps at 100, and is null without estimates", () => {
  assert.equal(coverageOf([topic("A", false, 40), topic("B", true, 35.4)]), 75);
  assert.equal(coverageOf([topic("A", false, 70), topic("B", false, 60)]), 100);
  assert.equal(coverageOf([topic("A", false), topic("B", false)]), null);
});

test("requireText trims the input and returns it", () => {
  assert.equal(requireText("  Data analysis  ", "Field", 200), "Data analysis");
});

test("error path: blank or too long input is refused with a plain message", () => {
  assert.throws(() => requireText("   ", "Field", 200), /Field is required\./);
  assert.throws(() => requireText("x".repeat(201), "Field", 200), /Field must be 200 characters or fewer\./);
});
