import assert from "node:assert/strict";
import { test } from "node:test";
import { questLook, toQuestSettings } from "./settings";

test("off by default and for damaged values", () => {
  for (const value of [undefined, null, "x", {}, { system: "yes", ui: 1 }]) {
    assert.deepEqual(toQuestSettings(value), { system: false, ui: false });
  }
});

test("an earlier Quest view choice turns the system on, until it is switched off", () => {
  assert.equal(toQuestSettings({ view: "quest" }).system, true);
  assert.equal(toQuestSettings({ view: "quest", system: false }).system, false);
});

test("the look needs both switches", () => {
  assert.equal(questLook({ system: true, ui: true }), true);
  assert.equal(questLook({ system: false, ui: true }), false);
  assert.equal(questLook({ system: true, ui: false }), false);
});
