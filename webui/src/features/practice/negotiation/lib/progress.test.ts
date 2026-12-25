/**
 * Tests for negotiation progress helpers. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/negotiation/lib/progress.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { NegotiationHistoryEntry } from "../types";
import { MAX_HISTORY, averageScore, recordSession } from "./progress";

function entry(scenarioId: string, score = 50): NegotiationHistoryEntry {
  return {
    scenarioId,
    title: `Scenario ${scenarioId}`,
    domain: "salary",
    difficulty: "intermediate",
    score,
    outcome: "agreed",
    reviewCount: 1,
    endedAt: "2026-12-01T10:00:00.000Z",
  };
}

test("recordSession puts the newest entry first", () => {
  let history: NegotiationHistoryEntry[] = [];
  history = recordSession(history, entry("a"));
  history = recordSession(history, entry("b"));
  assert.deepEqual(history.map((item) => item.scenarioId), ["b", "a"]);
});

test("a repeat of the same scenario replaces the old entry", () => {
  let history: NegotiationHistoryEntry[] = [];
  history = recordSession(history, entry("a", 40));
  history = recordSession(history, entry("b", 60));
  history = recordSession(history, entry("a", 90));
  assert.deepEqual(history.map((item) => [item.scenarioId, item.score]), [
    ["a", 90],
    ["b", 60],
  ]);
});

test("the history is capped at MAX_HISTORY and keeps the newest", () => {
  let history: NegotiationHistoryEntry[] = [];
  for (let i = 0; i < MAX_HISTORY + 5; i += 1) {
    history = recordSession(history, entry(`s${i}`));
  }
  assert.equal(history.length, MAX_HISTORY);
  assert.equal(history[0].scenarioId, `s${MAX_HISTORY + 4}`);
  assert.equal(history[history.length - 1].scenarioId, "s5");
});

test("recordSession does not change the input list", () => {
  const history = [entry("a")];
  recordSession(history, entry("b"));
  assert.deepEqual(history.map((item) => item.scenarioId), ["a"]);
});

test("averageScore returns null for an empty history", () => {
  assert.equal(averageScore([]), null);
});

test("averageScore rounds the mean score", () => {
  assert.equal(averageScore([entry("a", 50)]), 50);
  assert.equal(averageScore([entry("a", 50), entry("b", 75)]), 63);
  assert.equal(averageScore([entry("a", 0), entry("b", 0), entry("c", 100)]), 33);
});
