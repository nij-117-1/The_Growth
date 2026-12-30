import assert from "node:assert/strict";
import test from "node:test";
import { learnedCount, mergeRound, nextGroup, reachedPass, summariseRound, type SetProgress } from "./progress";

const groupOf = (char: string) => (["あ", "い", "う"].includes(char) ? "a-row" : char === "か" ? "ka-row" : undefined);

test("summariseRound counts right answers and lists each missed letter once", () => {
  const result = summariseRound(
    [
      { char: "あ", ok: true },
      { char: "い", ok: false },
      { char: "い", ok: false },
      { char: "か", ok: true },
      { char: "x", ok: false },
    ],
    groupOf,
  );
  assert.deepEqual(result, {
    "a-row": { right: 1, total: 3, missed: ["い"] },
    "ka-row": { right: 1, total: 1, missed: [] },
  });
});

test("reachedPass needs 80 percent of a round, and an empty round never passes", () => {
  assert.equal(reachedPass({ right: 4, total: 5, missed: ["う"] }), true);
  assert.equal(reachedPass({ right: 3, total: 5, missed: ["う", "え"] }), false);
  assert.equal(reachedPass({ right: 0, total: 0, missed: [] }), false);
});

test("mergeRound replaces the numbers but keeps a group passed once it was passed", () => {
  const passed = mergeRound(undefined, { right: 5, total: 5, missed: [] });
  assert.equal(passed.passed, true);
  const worse = mergeRound(passed, { right: 1, total: 5, missed: ["あ", "い"] });
  assert.deepEqual(worse, { right: 1, total: 5, missed: ["あ", "い"], passed: true });
  const failed = mergeRound(undefined, { right: 1, total: 5, missed: ["あ"] });
  assert.equal(failed.passed, false);
});

test("nextGroup returns the first unlearned group, or null when all are learned", () => {
  const titles = ["a-row", "ka-row", "sa-row"];
  const progress: SetProgress = { "a-row": mergeRound(undefined, { right: 5, total: 5, missed: [] }) };
  assert.equal(nextGroup(titles, {}), 0);
  assert.equal(nextGroup(titles, progress), 1);
  assert.equal(learnedCount(titles, progress), 1);
  const all: SetProgress = Object.fromEntries(titles.map((title) => [title, mergeRound(undefined, { right: 5, total: 5, missed: [] })]));
  assert.equal(nextGroup(titles, all), null);
  assert.equal(learnedCount(titles, all), 3);
});
