import assert from "node:assert/strict";
import { test } from "node:test";
import { addSet, buildSet, DECOYS, normalizeRecord, score, SET_SIZE } from "./signals";

test("every set has eight different messages, three to five of them coded", () => {
  for (const level of [1, 2, 3] as const) {
    for (let seed = 0; seed < 300; seed++) {
      const set = buildSet(seed, level);
      const coded = set.filter((s) => s.coded).length;
      assert.equal(set.length, SET_SIZE);
      assert.equal(new Set(set.map((s) => s.text)).size, SET_SIZE);
      assert.ok(coded >= 3 && coded <= 5, `seed ${seed}: ${coded}`);
    }
  }
});

test("the same seed gives the same set", () => {
  assert.deepEqual(buildSet(42, 3), buildSet(42, 3));
});

test("there are enough decoys to fill a set", () => {
  assert.ok(DECOYS.length >= SET_SIZE);
});

test("marking separates misses from false alarms, and a set counts once", () => {
  const set = buildSet(7, 2);
  assert.deepEqual(score(set, set.map((s) => s.coded)).misses, 0);
  const all = score(set, set.map(() => true));
  assert.equal(all.falseAlarms, set.filter((s) => !s.coded).length);
  const once = addSet(normalizeRecord({}), "a", all);
  assert.equal(addSet(once, "a", all), once);
  assert.equal(once.hits, all.hits);
});
