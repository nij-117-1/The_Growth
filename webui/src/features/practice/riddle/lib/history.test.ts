// Checks the pure riddle history rules. History is kept in the browser (not per user, not per
// skill), so these tests cover the logic only, not the storage.
import test from "node:test";
import assert from "node:assert/strict";
import { HISTORY_LIMIT, archiveRound, isRoundSolved, riddleStats, riddleTitle, roundStatus } from "./history";
import type { RiddleHistoryEntry, RiddleRound } from "../types";

type Attempt = { evaluation: { is_correct: boolean } };

const round = (attempts: Attempt[], gaveUp = false): RiddleRound =>
  ({ riddle: { riddle_text: "What has keys but cannot open locks?" }, attempts, gaveUp }) as unknown as RiddleRound;

const right: Attempt = { evaluation: { is_correct: true } };
const wrong: Attempt = { evaluation: { is_correct: false } };

test("isRoundSolved: the latest attempt decides, not an earlier one", () => {
  assert.equal(isRoundSolved(round([right, wrong])), false);
  assert.equal(isRoundSolved(round([wrong, right])), true);
});

test("isRoundSolved: a round with no attempts is not solved", () => {
  assert.equal(isRoundSolved(round([])), false);
});

test("roundStatus: solved, solution revealed, and not solved are distinct", () => {
  assert.equal(roundStatus(round([right])), "Solved");
  assert.equal(roundStatus(round([wrong], true)), "Solution revealed");
  assert.equal(roundStatus(round([wrong])), "Not solved");
});

test("archiveRound: adds the round to the front of the history", () => {
  const history: RiddleHistoryEntry[] = [{ id: "old", savedAt: "2026-12-01", round: round([]) }];
  const next = archiveRound(history, round([right]), "2026-12-02", "new");
  assert.deepEqual(
    next.map((entry) => entry.id),
    ["new", "old"],
  );
});

test("archiveRound: a null round leaves the history unchanged (error path)", () => {
  const history: RiddleHistoryEntry[] = [];
  assert.equal(archiveRound(history, null, "2026-12-02", "new"), history);
});

test("archiveRound: the history is capped at HISTORY_LIMIT", () => {
  let history: RiddleHistoryEntry[] = [];
  for (let i = 0; i < HISTORY_LIMIT + 3; i += 1) {
    history = archiveRound(history, round([]), "2026-12-02", String(i));
  }
  assert.equal(history.length, HISTORY_LIMIT);
  assert.equal(history[0].id, String(HISTORY_LIMIT + 2));
});

test("riddleTitle: uses the first non-empty line and strips markdown", () => {
  assert.equal(riddleTitle("\n\n**I have keys**\nmore text"), "I have keys");
});

test("riddleTitle: an empty riddle gives an empty title", () => {
  assert.equal(riddleTitle(""), "");
});

test("riddleTitle: long lines are cut to maxLength with an ellipsis", () => {
  const title = riddleTitle("a".repeat(120));
  assert.equal(title.length, 90);
  assert.ok(title.endsWith("…"));
});

test("riddleStats: counts played, solved and first-try rounds, skipping untouched ones", () => {
  const entry = (value: RiddleRound, id: string): RiddleHistoryEntry => ({ id, savedAt: "2026-12-30T00:00:00Z", round: value });
  const history = [
    entry(round([wrong, right]), "a"),
    entry({ ...round([right]), hints: ["look again"] }, "b"),
    entry(round([], true), "c"),
    entry(round([]), "d"),
  ];
  assert.deepEqual(riddleStats(history, round([right])), { played: 4, solved: 3, firstTry: 1 });
  assert.deepEqual(riddleStats([], null), { played: 0, solved: 0, firstTry: 0 });
});
