/**
 * Tests for how one checklist change updates the saved checklists.
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/checklists/lib/reducer.test.ts')"
 */
import test from "node:test";
import assert from "node:assert/strict";
import { LIMITS, flatItems, isComplete, listCount, nextPlace, type ChecklistStore } from "./model";
import { applyChecklistChange, emptyStore } from "./reducer";
import { checklistChange, type ChecklistChange } from "./schema";

const counter = () => { let n = 0; return () => `id-${++n}`; };

function run(store: ChecklistStore, change: ChecklistChange, newId = counter()): ChecklistStore {
  return applyChecklistChange(store, change, newId);
}

/** A store with one list, one section, one subsection, and two items in each group. */
function sample(): { store: ChecklistStore; listId: string; sectionId: string; subId: string; items: string[] } {
  let store = emptyStore();
  const ids = counter();
  store = run(store, { type: "add-list", title: "Lisbon" }, ids);
  const listId = store.lists[0].id;
  store = run(store, { type: "add-section", list: listId, title: "Documents" }, ids);
  const sectionId = store.lists[0].sections[0].id;
  store = run(store, { type: "add-subsection", list: listId, section: sectionId, title: "Visa" }, ids);
  const subId = store.lists[0].sections[0].subsections[0].id;
  store = run(store, { type: "add-item", list: listId, group: sectionId, label: "Passport" }, ids);
  store = run(store, { type: "add-item", list: listId, group: sectionId, label: "Insurance" }, ids);
  store = run(store, { type: "add-item", list: listId, group: subId, label: "Form" }, ids);
  const items = flatItems(store.lists[0]).map((p) => p.item.id);
  return { store, listId, sectionId, subId, items };
}

test("add-list makes a checklist with a run id and no finished runs", () => {
  const store = run(emptyStore(), { type: "add-list", title: "Trip" });
  assert.equal(store.lists.length, 1);
  assert.equal(store.lists[0].title, "Trip");
  assert.equal(store.lists[0].finished, 0);
  assert.notEqual(store.lists[0].run, store.lists[0].id);
});

test("sections hold their own items and subsections, and items land in the group they were added to", () => {
  const { store, sectionId, subId } = sample();
  const section = store.lists[0].sections[0];
  assert.deepEqual(section.items.map((i) => i.label), ["Passport", "Insurance"]);
  assert.equal(section.id, sectionId);
  assert.deepEqual(section.subsections[0].items.map((i) => i.label), ["Form"]);
  assert.equal(section.subsections[0].id, subId);
  assert.deepEqual(flatItems(store.lists[0]).map((p) => p.path), [["Documents"], ["Documents"], ["Documents", "Visa"]]);
});

test("toggling an item inside a subsection changes only that item", () => {
  const { store, listId, items } = sample();
  const next = run(store, { type: "toggle-item", list: listId, item: items[2], done: true });
  assert.deepEqual(flatItems(next.lists[0]).map((p) => p.item.done), [false, false, true]);
  assert.equal(listCount(next.lists[0]).done, 1);
});

test("restart unticks everything, keeps the shape, and counts one finished run only when the list was complete", () => {
  const { store, listId, items } = sample();
  const half = run(store, { type: "toggle-item", list: listId, item: items[0], done: true });
  const restarted = run(half, { type: "restart", list: listId });
  assert.equal(restarted.lists[0].finished, 0, "a half-done list is not a finished run");
  assert.equal(listCount(restarted.lists[0]).done, 0);
  assert.equal(restarted.lists[0].sections[0].subsections[0].items.length, 1, "the shape is kept");

  let full = store;
  for (const id of items) full = run(full, { type: "toggle-item", list: listId, item: id, done: true });
  assert.equal(isComplete(full.lists[0]), true);
  const again = run(full, { type: "restart", list: listId });
  assert.equal(again.lists[0].finished, 1);
  assert.notEqual(again.lists[0].run, full.lists[0].run, "a restart changes the run id");
  assert.equal(listCount(again.lists[0]).done, 0);
});

test("removing a subsection keeps its section and the section's own items", () => {
  const { store, listId, subId } = sample();
  const next = run(store, { type: "remove-subsection", list: listId, subsection: subId });
  assert.equal(next.lists[0].sections[0].subsections.length, 0);
  assert.equal(next.lists[0].sections[0].items.length, 2);
});

test("removing a section removes its items; removing an item updates completion", () => {
  const { store, listId, sectionId, items } = sample();
  const noSection = run(store, { type: "remove-section", list: listId, section: sectionId });
  assert.equal(flatItems(noSection.lists[0]).length, 0);

  let full = store;
  for (const id of items) full = run(full, { type: "toggle-item", list: listId, item: id, done: true });
  const removed = run(full, { type: "remove-item", list: listId, item: items[2] });
  assert.equal(isComplete(removed.lists[0]), true, "removing the only open item completes the list");
});

test("nextPlace is the first open item in display order, across sections and subsections", () => {
  const { store, listId, items } = sample();
  assert.equal(nextPlace(store.lists[0])?.item.id, items[0]);
  const skipped = run(store, { type: "toggle-item", list: listId, item: items[0], done: true });
  assert.equal(nextPlace(skipped.lists[0])?.item.id, items[1]);
});

test("unknown ids change nothing", () => {
  const { store, listId } = sample();
  assert.deepEqual(run(store, { type: "toggle-item", list: "nope", item: "nope", done: true }), store);
  assert.deepEqual(run(store, { type: "remove-item", list: listId, item: "nope" }), store);
  assert.deepEqual(run(store, { type: "add-item", list: listId, group: "nope", label: "x" }), store);
  assert.deepEqual(run(store, { type: "remove-list", list: "nope" }).lists.map((l) => l.id), [listId]);
});

test("rename-list changes only the title and keeps the list's items", () => {
  const { store, listId } = sample();
  const renamed = run(store, { type: "rename-list", list: listId, title: "Renamed" });
  assert.equal(renamed.lists[0].title, "Renamed");
  assert.deepEqual(renamed.lists[0].sections, store.lists[0].sections);
});

test("the limits hold: the most checklists, sections, subsections and items are enforced", () => {
  let store = emptyStore();
  const ids = counter();
  for (let i = 0; i < LIMITS.lists + 3; i++) store = run(store, { type: "add-list", title: `L${i}` }, ids);
  assert.equal(store.lists.length, LIMITS.lists);

  const listId = store.lists[0].id;
  for (let i = 0; i < LIMITS.sections + 2; i++) store = run(store, { type: "add-section", list: listId, title: `S${i}` }, ids);
  assert.equal(store.lists[0].sections.length, LIMITS.sections);

  const sectionId = store.lists[0].sections[0].id;
  for (let i = 0; i < LIMITS.subsections + 2; i++) store = run(store, { type: "add-subsection", list: listId, section: sectionId, title: `Sub${i}` }, ids);
  assert.equal(store.lists[0].sections[0].subsections.length, LIMITS.subsections);

  for (let i = 0; i < LIMITS.itemsPerGroup + 2; i++) store = run(store, { type: "add-item", list: listId, group: sectionId, label: `I${i}` }, ids);
  assert.equal(store.lists[0].sections[0].items.length, LIMITS.itemsPerGroup);
});

test("the change schema rejects blank or oversized text and unknown change types", () => {
  assert.equal(checklistChange.safeParse({ type: "add-list", title: "   " }).success, false);
  assert.equal(checklistChange.safeParse({ type: "add-list", title: "x".repeat(LIMITS.titleLength + 1) }).success, false);
  assert.equal(checklistChange.safeParse({ type: "add-item", list: "l", group: "g", label: "x".repeat(LIMITS.labelLength + 1) }).success, false);
  assert.equal(checklistChange.safeParse({ type: "explode", list: "l" }).success, false);
  assert.equal(checklistChange.safeParse({ type: "add-list", title: "  Trip  " }).success, true);
});
