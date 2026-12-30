import assert from "node:assert/strict";
import { test } from "node:test";
import type { PracticeEntry } from "../../practice/lib/log";
import { ACTIVITIES, DRILL_ACTIVITIES, type Activity } from "./exercises";
import { recentRounds, suggestDrill } from "./next";
import { standings } from "./levels";

const entry = (activity: string, correct: number, total: number, kind: PracticeEntry["kind"] = "memory"): PracticeEntry => ({
  at: "2026-12-01T10:00:00.000Z",
  kind,
  activity,
  correct,
  total,
  ms: null,
});

test("suggests the first untried drill, skipping ones already tried", () => {
  const fresh = standings([]);
  assert.equal(suggestDrill(fresh, ACTIVITIES), "words");
  const some = standings([entry("words", 6, 6), entry("numbers", 2, 5)]);
  assert.equal(suggestDrill(some, ACTIVITIES), "names");
});

test("when all are tried, suggests the lowest last share, ties to the earlier drill", () => {
  const log = [
    entry("words", 6, 6),
    entry("numbers", 3, 5),
    entry("names", 2, 5),
    entry("list", 4, 5),
    entry("palace", 2, 3),
  ];
  assert.equal(suggestDrill(standings(log), ACTIVITIES), "names");
  const tie = standings([entry("words", 1, 2), entry("numbers", 2, 4), entry("names", 5, 5), entry("list", 5, 5), entry("palace", 3, 3)]);
  assert.equal(suggestDrill(tie, DRILL_ACTIVITIES), "words");
});

test("excludes the drill just finished, and never returns nothing", () => {
  assert.equal(suggestDrill(standings([]), DRILL_ACTIVITIES, "words"), "numbers");
  const only: Activity[] = ["words"];
  assert.equal(suggestDrill(standings([]), only, "words"), "words");
});

test("recent rounds are newest first, only for that drill, and capped", () => {
  const log = [
    entry("words", 1, 6),
    entry("numbers", 4, 4),
    entry("words", 2, 6, "think"),
    entry("words", 3, 6),
    entry("words", 4, 6),
    entry("words", 5, 6),
    entry("words", 6, 6),
  ];
  assert.deepEqual(recentRounds(log, "words", 3), [
    { correct: 6, total: 6 },
    { correct: 5, total: 6 },
    { correct: 4, total: 6 },
  ]);
  assert.deepEqual(recentRounds(log, "names"), []);
  assert.equal(recentRounds(log, "words").length, 5);
});
