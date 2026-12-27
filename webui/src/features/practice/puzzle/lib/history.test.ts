// Checks the pure puzzle history rules. Rounds are kept in the browser (not per user, not per
// skill), so these tests cover the logic only, not the storage.
import test from "node:test";
import assert from "node:assert/strict";
import { HISTORY_LIMIT, isSolved, summariseHistory, upsertRound } from "./history";
import type { PuzzleRound } from "../types";

type Attempt = { evaluation: { is_correct: boolean } };

const round = (id: string, domain: string, attempts: Attempt[], gaveUp = false): PuzzleRound =>
  ({
    id,
    gaveUp,
    attempts,
    settings: { target_domain: domain },
  }) as unknown as PuzzleRound;

const right: Attempt = { evaluation: { is_correct: true } };
const wrong: Attempt = { evaluation: { is_correct: false } };

test("isSolved: a correct attempt counts as solved", () => {
  assert.equal(isSolved(round("a", "verbal", [wrong, right])), true);
});

test("isSolved: opening the solution (gaveUp) never counts as solved, even with a correct attempt", () => {
  assert.equal(isSolved(round("a", "verbal", [right], true)), false);
});

test("summariseHistory: empty history gives zero totals and no average", () => {
  const stats = summariseHistory([]);
  assert.deepEqual(stats, { total: 0, solved: 0, averageAttemptsToSolve: null, byDomain: [] });
});

test("summariseHistory: totals, average attempts over solved rounds, and per-domain counts", () => {
  const rounds = [
    round("1", "lateral", [wrong, right]),
    round("2", "verbal", [wrong]),
    round("3", "lateral", [right], true),
  ];
  const stats = summariseHistory(rounds);
  assert.equal(stats.total, 3);
  assert.equal(stats.solved, 1);
  assert.equal(stats.averageAttemptsToSolve, 2);
  assert.deepEqual(stats.byDomain, [
    { domain: "lateral", total: 2, solved: 1 },
    { domain: "verbal", total: 1, solved: 0 },
  ]);
});

test("upsertRound: replaces a round with the same id and puts it first", () => {
  const rounds = [round("1", "verbal", []), round("2", "verbal", [])];
  const updated = round("2", "verbal", [right]);
  const next = upsertRound(rounds, updated);
  assert.deepEqual(
    next.map((item) => item.id),
    ["2", "1"],
  );
  assert.equal(next[0], updated);
});

test("upsertRound: the list is capped at HISTORY_LIMIT", () => {
  let rounds: PuzzleRound[] = [];
  for (let i = 0; i < HISTORY_LIMIT + 5; i += 1) {
    rounds = upsertRound(rounds, round(String(i), "verbal", []));
  }
  assert.equal(rounds.length, HISTORY_LIMIT);
  assert.equal(rounds[0].id, String(HISTORY_LIMIT + 4));
});
