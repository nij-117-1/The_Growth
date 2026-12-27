// src/features/practice/foresight-trainer/lib/progress.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { inMasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { ForesightHistoryEntry, Scores } from "../types";
import { MAX_HISTORY, averageOverall, overallOf, recordScenario } from "./progress";

function entry(scenarioId: string, average: number): ForesightHistoryEntry {
  return {
    scenarioId,
    title: `Title ${scenarioId}`,
    archetype: "planner",
    skill_assessment: "competent",
    average,
    decisions: 3,
    endedAt: "2026-12-27T00:00:00.000Z",
    transcript: "",
    focus: "",
  } as unknown as ForesightHistoryEntry;
}

describe("overallOf", () => {
  it("is the mean of the five dimensions to one decimal (happy path)", () => {
    const scores = { foresight: 8, empathy: 7, creativity: 6, risk_awareness: 9, reasoning_quality: 5 } as unknown as Scores;
    assert.equal(overallOf(scores), 7);
  });
});

describe("recordScenario", () => {
  it("puts the newest finished scenario first (happy path)", () => {
    const list = recordScenario([entry("a", 6)], entry("b", 8));
    assert.deepEqual(list.map((item) => item.scenarioId), ["b", "a"]);
  });

  it("replaces a repeat of the same scenario instead of adding a duplicate", () => {
    const list = recordScenario([entry("a", 6), entry("b", 5)], entry("a", 9));
    assert.deepEqual(list.map((item) => item.scenarioId), ["a", "b"]);
    assert.equal(list[0].average, 9);
  });

  it("keeps at most MAX_HISTORY entries, dropping the oldest", () => {
    let list: ForesightHistoryEntry[] = [];
    for (let i = 0; i < MAX_HISTORY + 5; i += 1) list = recordScenario(list, entry(`s${i}`, 5));
    assert.equal(list.length, MAX_HISTORY);
    assert.equal(list[0].scenarioId, `s${MAX_HISTORY + 4}`);
  });
});

describe("averageOverall", () => {
  it("is null when nothing has finished (empty state)", () => {
    assert.equal(averageOverall([]), null);
  });

  it("averages the finished scenarios to one decimal (happy path)", () => {
    assert.equal(averageOverall([entry("a", 6), entry("b", 7)]), 6.5);
  });
});

describe("skill scope (records from another skill stay out of this one)", () => {
  it("shows a saved session only under the skill it was saved with", () => {
    const savedUnderA = { masterSubjectId: "skill-a" };
    const scopeA = { activeId: "skill-a", legacyId: "skill-a" };
    const scopeB = { activeId: "skill-b", legacyId: "skill-a" };
    assert.equal(inMasterSubjectScope(savedUnderA, scopeA), true);
    assert.equal(inMasterSubjectScope(savedUnderA, scopeB), false);
  });
});
