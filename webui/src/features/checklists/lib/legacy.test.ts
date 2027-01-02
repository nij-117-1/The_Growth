/**
 * Tests for moving the old trip checklist into the new checklists.
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/checklists/lib/legacy.test.ts')"
 */
import test from "node:test";
import assert from "node:assert/strict";
import { flatItems, isComplete } from "./model";
import { isLegacyTripState, legacyTripToChecklist } from "./legacy";
import { storedStore } from "./schema";

test("ticks carry over by item id, and own items form their own section", () => {
  const list = legacyTripToChecklist({
    id: "run-1",
    ticked: ["visa", "medicine"],
    own: [{ id: "own-1", label: "plug adapter" }],
  });
  const done = flatItems(list).filter((p) => p.item.done).map((p) => p.item.id);
  assert.deepEqual(done, ["visa", "medicine"]);
  assert.equal(list.sections.at(-1)?.title, "Your own items");
  assert.deepEqual(list.sections.at(-1)?.items, [{ id: "own-1", label: "plug adapter", done: false }]);
  assert.equal(list.title, "Trip checklist");
  assert.equal(list.run, "run-1", "the old run id is kept, so its activity entry is not repeated");
});

test("an old trip is complete only when its fixed and own items are all ticked", () => {
  const all = legacyTripToChecklist({ id: "r", ticked: [], own: [] });
  const ids = flatItems(all).map((p) => p.item.id);
  assert.equal(isComplete(legacyTripToChecklist({ id: "r", ticked: ids, own: [] })), true);
  const withOwn = { id: "r", ticked: ids, own: [{ id: "mine", label: "Adapter" }] };
  assert.equal(isComplete(legacyTripToChecklist(withOwn)), false);
  assert.equal(isComplete(legacyTripToChecklist({ ...withOwn, ticked: [...ids, "mine"] })), true);
});

test("an empty old trip still converts to a valid checklist with the fixed sections", () => {
  const list = legacyTripToChecklist({ id: "first", ticked: [], own: [] });
  assert.equal(list.sections.length, 5);
  assert.equal(list.sections.some((s) => s.title === "Your own items"), false);
  assert.equal(isComplete(list), false);
  assert.equal(storedStore.safeParse({ lists: [list] }).success, true);
});

test("a saved value is recognised as an old trip only when its shape matches", () => {
  assert.equal(isLegacyTripState({ id: "x", ticked: [], own: [] }), true);
  assert.equal(isLegacyTripState({ id: "x" }), false);
  assert.equal(isLegacyTripState(null), false);
  assert.equal(isLegacyTripState("damaged"), false);
});
