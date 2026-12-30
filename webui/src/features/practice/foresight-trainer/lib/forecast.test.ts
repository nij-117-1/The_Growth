import assert from "node:assert/strict";
import { test } from "node:test";
import { causedByScene, effectsOf, hitRate, markSeen, tallyOf } from "./forecast";
import type { ForesightHistoryEntry } from "../types";

test("effects leave out the hidden reveal and the complication", () => {
  const effects = effectsOf({ immediate_effects: ["a"], delayed_effects: ["b"], hidden_reveal: "c", new_complication: "d" });
  assert.deepEqual(effects, ["a", "b"]);
});

test("the consequences belong to the scene before, or to the last scene when finished", () => {
  assert.equal(causedByScene({ sceneNumber: 2, complete: false }), 1);
  assert.equal(causedByScene({ sceneNumber: 3, complete: true }), 3);
});

test("ticking toggles, and 'none' still counts the scene as answered", () => {
  const one = markSeen(undefined, 1, 0, 3);
  assert.deepEqual(tallyOf(one), { seen: 1, total: 3 });
  assert.deepEqual(tallyOf(markSeen(one, 1, 0, 3)), { seen: 0, total: 3 });
  assert.deepEqual(tallyOf(markSeen(one, 2, null, 2)), { seen: 1, total: 5 });
  assert.equal(tallyOf(undefined), null);
});

test("hit rate ignores scenarios with no answers", () => {
  const entry = (foresaw?: { seen: number; total: number }) => ({ foresaw }) as ForesightHistoryEntry;
  assert.equal(hitRate([entry()]), null);
  assert.equal(hitRate([entry({ seen: 1, total: 3 }), entry(), entry({ seen: 2, total: 3 })]), 50);
});
