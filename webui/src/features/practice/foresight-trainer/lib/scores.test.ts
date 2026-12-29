// src/features/practice/foresight-trainer/lib/scores.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { ForesightHistoryEntry, Scores } from "../types";
import { averageOverall, overallOf } from "./progress";

function scores(values: number[]): Scores {
  const [foresight, empathy, creativity, risk_awareness, reasoning_quality] = values;
  return { foresight, empathy, creativity, risk_awareness, reasoning_quality } as Scores;
}

function entry(average: number): ForesightHistoryEntry {
  return { scenarioId: String(average), average } as unknown as ForesightHistoryEntry;
}

describe("overallOf (table)", () => {
  const cases: [string, number[], number][] = [
    ["all zero", [0, 0, 0, 0, 0], 0],
    ["all ten", [10, 10, 10, 10, 10], 10],
    ["one point off the floor", [0, 0, 0, 0, 1], 0.2],
    ["rounds to one decimal", [1, 2, 2, 2, 2], 1.8],
    ["near the top, not capped", [10, 10, 10, 10, 9], 9.8],
  ];
  for (const [name, values, expected] of cases) {
    it(name, () => {
      assert.equal(overallOf(scores(values)), expected);
    });
  }
});

describe("averageOverall (table)", () => {
  const cases: [string, number[], number | null][] = [
    ["no finished scenario", [], null],
    ["one scenario is its own average", [5], 5],
    ["rounds 1.666 to 1.7", [1, 2, 2], 1.7],
    ["keeps a whole average", [4, 6, 8], 6],
  ];
  for (const [name, averages, expected] of cases) {
    it(name, () => {
      assert.equal(averageOverall(averages.map(entry)), expected);
    });
  }
});
