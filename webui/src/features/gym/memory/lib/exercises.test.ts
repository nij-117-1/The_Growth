import assert from "node:assert/strict";
import { test } from "node:test";
import { ACTIVITIES, DRILL_ACTIVITIES, isDrillActivity, EXERCISES } from "./exercises";
import { MAX_LEVEL, sizeFor } from "./levels";

test("only the four drills are valid drill pages, and palace has its own page", () => {
  const cases: Array<[string, boolean]> = [
    ["words", true],
    ["numbers", true],
    ["names", true],
    ["list", true],
    ["palace", false],
    ["", false],
    ["Words", false],
    ["../words", false],
    ["words/extra", false],
  ];
  for (const [value, expected] of cases) assert.equal(isDrillActivity(value), expected, `"${value}"`);
  assert.deepEqual(DRILL_ACTIVITIES, ["words", "numbers", "names", "list"]);
});

test("every activity has a page link that matches its name", () => {
  for (const activity of ACTIVITIES) {
    assert.equal(EXERCISES[activity].href, `/remember/memory/${activity}`);
  }
});

test("study size grows with level and stays inside each drill's range", () => {
  const range: Array<[(typeof ACTIVITIES)[number], number, number]> = [
    ["words", 6, 24],
    ["numbers", 4, 13],
    ["names", 3, 12],
    ["list", 4, 13],
    ["palace", 3, 12],
  ];
  for (const [activity, first, last] of range) {
    assert.equal(sizeFor(activity, 1), first, `${activity} level 1`);
    assert.equal(sizeFor(activity, MAX_LEVEL), last, `${activity} top level`);
    for (let level = 2; level <= MAX_LEVEL; level++) {
      assert.ok(sizeFor(activity, level) >= sizeFor(activity, level - 1), `${activity} never shrinks at level ${level}`);
    }
  }
});
