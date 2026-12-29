import { test } from "node:test";
import assert from "node:assert/strict";
import type { ClarityHistoryEntry } from "../types";
import { MAX_HISTORY, overallStats, recordAttempt, topFillers } from "./progress";

const record = (roundId: string, score: number, fillers: string[] = [], title = `Round ${roundId}`) => ({
  roundId,
  title,
  startedAt: "2026-12-28T09:00:00.000Z",
  score,
  fillers,
});

test("happy path: a new scenario is added first with its score and fillers", () => {
  const history = recordAttempt([], record("a", 6, ["um"]));
  assert.equal(history.length, 1);
  assert.deepEqual(history[0], {
    roundId: "a",
    title: "Round a",
    startedAt: "2026-12-28T09:00:00.000Z",
    scores: [6],
    fillers: ["um"],
  });
});

test("a repeat attempt on the same scenario appends the score and keeps the first start time", () => {
  let history = recordAttempt([], record("a", 4, ["um"]));
  history = recordAttempt(history, { ...record("a", 7, ["so"], "Renamed"), startedAt: "2026-12-29T10:00:00.000Z" });
  assert.equal(history.length, 1);
  assert.deepEqual(history[0].scores, [4, 7]);
  assert.deepEqual(history[0].fillers, ["um", "so"]);
  assert.equal(history[0].title, "Renamed");
  assert.equal(history[0].startedAt, "2026-12-28T09:00:00.000Z");
});

test("the most recently worked scenario moves to the front", () => {
  let history = recordAttempt([], record("a", 5));
  history = recordAttempt(history, record("b", 6));
  history = recordAttempt(history, record("a", 7));
  assert.deepEqual(
    history.map((entry) => entry.roundId),
    ["a", "b"],
  );
});

test("history is capped at MAX_HISTORY scenarios, dropping the oldest", () => {
  let history: ClarityHistoryEntry[] = [];
  for (let i = 0; i < MAX_HISTORY + 5; i++) {
    history = recordAttempt(history, record(`r${i}`, 5));
  }
  assert.equal(history.length, MAX_HISTORY);
  assert.equal(history[0].roundId, `r${MAX_HISTORY + 4}`);
  assert.ok(!history.some((entry) => entry.roundId === "r0"));
});

test("overallStats: empty state is zero rounds, zero attempts, zero average", () => {
  assert.deepEqual(overallStats([]), { rounds: 0, attempts: 0, averageScore: 0 });
});

test("overallStats: average is over every attempt, not every scenario", () => {
  const history: ClarityHistoryEntry[] = [
    { roundId: "a", title: "A", startedAt: "", scores: [4, 6, 8], fillers: [] },
    { roundId: "b", title: "B", startedAt: "", scores: [10], fillers: [] },
  ];
  assert.deepEqual(overallStats(history), { rounds: 2, attempts: 4, averageScore: 7 });
});

test("topFillers: counts case-insensitively across scenarios, most frequent first", () => {
  const history: ClarityHistoryEntry[] = [
    { roundId: "a", title: "A", startedAt: "", scores: [5], fillers: ["Um", "basically"] },
    { roundId: "b", title: "B", startedAt: "", scores: [5], fillers: ["um ", "so", "UM"] },
    { roundId: "c", title: "C", startedAt: "", scores: [5], fillers: ["basically", "  "] },
  ];
  assert.deepEqual(topFillers(history), [
    { word: "um", count: 3 },
    { word: "basically", count: 2 },
    { word: "so", count: 1 },
  ]);
});

test("topFillers: respects the limit and returns nothing for empty history", () => {
  assert.deepEqual(topFillers([]), []);
  const history: ClarityHistoryEntry[] = [
    { roundId: "a", title: "A", startedAt: "", scores: [5], fillers: ["a", "b", "c", "d"] },
  ];
  assert.equal(topFillers(history, 2).length, 2);
  assert.equal(topFillers(history).length, 3);
});
