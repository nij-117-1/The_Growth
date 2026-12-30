import assert from "node:assert/strict";
import { test } from "node:test";
import { addSet, buildSet, DECOYS, normalizeRecord, RECENT_SETS, score, setDetail, SET_SIZE } from "./signals";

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

test("a marked set adds its level and how each code went, and old records still read", () => {
  const set = buildSet(7, 2);
  const flagged = set.map((s) => s.coded);
  const detail = setDetail(set, flagged, 2);
  const caught = Object.values(detail.kinds).reduce((sum, k) => sum + k.caught, 0);
  assert.equal(caught, set.filter((s) => s.coded).length);

  const old = normalizeRecord({ hits: 2, done: ["a"] });
  assert.equal(old.recent, undefined);
  const next = normalizeRecord(addSet(old, "b", { ...score(set, flagged), ...detail }));
  assert.deepEqual(next.recent, [{ level: 2, right: SET_SIZE, total: SET_SIZE }]);
  assert.deepEqual(next.kinds, detail.kinds);
});

test("only the latest sets are kept for the recent list", () => {
  let record = normalizeRecord({});
  for (let i = 0; i < RECENT_SETS + 3; i++) record = addSet(record, `s${i}`, { hits: 1, misses: 0, falseAlarms: 0, cleared: 7, level: 1 });
  assert.equal(record.recent?.length, RECENT_SETS);
});

test("no two coded messages in a set hide the same words", () => {
  for (const level of [1, 2, 3] as const) {
    for (let seed = 0; seed < 300; seed++) {
      const hidden = buildSet(seed, level).filter((s) => s.kind).map((s) => s.why.at(-1));
      assert.equal(new Set(hidden).size, hidden.length, `level ${level} seed ${seed}`);
    }
  }
});
