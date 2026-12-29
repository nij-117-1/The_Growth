/** Rules for Signal Desk marking and saved records: what counts as a hit, a miss or a false alarm, and how records are capped. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { addSet, buildSet, normalizeRecord, score, SET_SIZE, type Signal } from "./signals";

const sig = (coded: boolean): Signal => ({ text: coded ? "coded" : "clean", coded, why: [] });

test("marking: each coded message flagged is a hit, each passed is a miss", () => {
  const signals = [sig(true), sig(true), sig(false)];
  assert.deepEqual(score(signals, [true, false, false]), { hits: 1, misses: 1, falseAlarms: 0, cleared: 1 });
});

test("marking: flagging clean messages gives false alarms, and passing them clears them", () => {
  const signals = [sig(false), sig(false), sig(true)];
  assert.deepEqual(score(signals, [true, true, true]), { hits: 1, misses: 0, falseAlarms: 2, cleared: 0 });
  assert.deepEqual(score(signals, [false, false, false]), { hits: 0, misses: 1, falseAlarms: 0, cleared: 2 });
});

test("marking: a set with nothing flagged scores every coded message as a miss", () => {
  const set = buildSet(11, 1);
  const result = score(set, set.map(() => false));
  assert.equal(result.hits, 0);
  assert.equal(result.misses, set.filter((s) => s.coded).length);
  assert.equal(result.cleared + result.falseAlarms, set.filter((s) => !s.coded).length);
});

test("marking: a perfect answer scores all hits and all cleared", () => {
  const set = buildSet(3, 3);
  const result = score(set, set.map((s) => s.coded));
  assert.equal(result.misses, 0);
  assert.equal(result.falseAlarms, 0);
  assert.equal(result.hits + result.cleared, SET_SIZE);
});

test("saved record: a set adds its scores and remembers its id", () => {
  const once = addSet(normalizeRecord({}), "set-a", { hits: 2, misses: 1, falseAlarms: 0, cleared: 5 });
  const twice = addSet(once, "set-b", { hits: 1, misses: 0, falseAlarms: 2, cleared: 0 });
  assert.deepEqual(twice, { hits: 3, misses: 1, falseAlarms: 2, cleared: 5, done: ["set-a", "set-b"] });
});

test("saved record: the list of counted sets keeps only the newest 200", () => {
  let record = normalizeRecord({});
  for (let i = 0; i < 202; i++) record = addSet(record, `set-${i}`, { hits: 0, misses: 0, falseAlarms: 0, cleared: 0 });
  assert.equal(record.done.length, 200);
  assert.equal(record.done[0], "set-2");
});

test("damaged saved record: a non-list done field and non-string ids are dropped", () => {
  const record = normalizeRecord({ done: ["ok", 3, null], cleared: 2.5 });
  assert.deepEqual(record.done, ["ok"]);
  assert.equal(record.cleared, 2);
});
