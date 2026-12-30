/**
 * Tests for the trip checklist's item order and the "next up" choice.
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/practical/trip/list.test.ts')"
 */
import test from "node:test";
import assert from "node:assert/strict";
import { OWN_TITLE, SECTIONS, allItems, nextItem, type TripState } from "./list";

const empty = (): TripState => ({ id: "first", ticked: [], own: [] });

test("allItems keeps section order and puts own items last under their own title", () => {
  const state: TripState = { ...empty(), own: [{ id: "own-1", label: "plug adapter" }] };
  const items = allItems(state);
  const fixed = SECTIONS.reduce((n, s) => n + s.items.length, 0);
  assert.equal(items.length, fixed + 1);
  assert.equal(items[0].section, SECTIONS[0].title);
  assert.deepEqual(items.at(-1), { id: "own-1", label: "plug adapter", section: OWN_TITLE });
});

test("nextItem is the first unticked item in display order", () => {
  const first = SECTIONS[0].items[0];
  const second = SECTIONS[0].items[1];
  assert.equal(nextItem(empty())?.id, first.id);
  assert.equal(nextItem({ ...empty(), ticked: [first.id] })?.id, second.id);
});

test("nextItem skips ticked items in later sections and includes own items once the fixed ones are done", () => {
  const fixedIds = SECTIONS.flatMap((s) => s.items.map((i) => i.id));
  const state: TripState = { ...empty(), ticked: fixedIds, own: [{ id: "own-1", label: "charger" }] };
  assert.deepEqual(nextItem(state), { id: "own-1", label: "charger", section: OWN_TITLE });
});

test("nextItem is undefined when every item is ticked", () => {
  const ids = allItems(empty()).map((i) => i.id);
  assert.equal(nextItem({ ...empty(), ticked: ids }), undefined);
});

test("nextItem ignores ticks for items that no longer exist", () => {
  const first = SECTIONS[0].items[0];
  assert.equal(nextItem({ ...empty(), ticked: ["gone-item"] })?.id, first.id);
});
