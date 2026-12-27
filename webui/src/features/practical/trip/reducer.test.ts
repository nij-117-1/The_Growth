/**
 * Tests for the trip checklist rules. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/practical/trip/reducer.test.ts')"
 * The checklist is shared across skills on purpose (no master-subject tag), so there is no skill-scope case here.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { MAX_OWN, SECTIONS, allIds, isComplete, type TripState } from "./list";
import { applyTripChange, emptyTrip, tripChange } from "./reducer";

const ids = () => { let n = 0; return () => `id-${++n}`; };
const firstId = SECTIONS[0].items[0].id;

test("happy path: tick, untick, add own item", () => {
  let state = applyTripChange(emptyTrip(), { type: "tick", item: firstId, on: true }, ids());
  assert.deepEqual(state.ticked, [firstId]);
  state = applyTripChange(state, { type: "tick", item: firstId, on: false }, ids());
  assert.deepEqual(state.ticked, []);
  state = applyTripChange(state, { type: "add", label: "plug adapter" }, ids());
  assert.deepEqual(state.own, [{ id: "id-1", label: "plug adapter" }]);
});

test("empty state: a new trip has nothing ticked or added and is not complete", () => {
  const state = emptyTrip();
  assert.deepEqual(state.ticked, []);
  assert.deepEqual(state.own, []);
  assert.equal(isComplete(state), false);
});

test("reset clears ticks, keeps own items, and changes the trip id", () => {
  const start: TripState = { id: "old", ticked: [firstId], own: [{ id: "x", label: "keep me" }] };
  const next = applyTripChange(start, { type: "reset" }, () => "new-trip");
  assert.equal(next.id, "new-trip");
  assert.deepEqual(next.ticked, []);
  assert.deepEqual(next.own, start.own);
});

test("remove drops the own item and its tick together", () => {
  const start: TripState = { id: "t", ticked: ["x"], own: [{ id: "x", label: "gone" }] };
  const next = applyTripChange(start, { type: "remove", item: "x" }, ids());
  assert.deepEqual(next.own, []);
  assert.deepEqual(next.ticked, []);
});

test("complete when every built-in and own item is ticked", () => {
  const start: TripState = { id: "t", ticked: [], own: [{ id: "o", label: "own" }] };
  const all = allIds(start);
  const done = all.reduce((s, id) => applyTripChange(s, { type: "tick", item: id, on: true }, ids()), start);
  assert.equal(isComplete(done), true);
});

test("error path: invalid input is rejected by the schema", () => {
  assert.equal(tripChange.safeParse({ type: "add", label: "   " }).success, false);
  assert.equal(tripChange.safeParse({ type: "add", label: "x".repeat(121) }).success, false);
  assert.equal(tripChange.safeParse({ type: "delete-all" }).success, false);
});

test("error path: a tick on an unknown item leaves the state unchanged", () => {
  const start = emptyTrip();
  assert.equal(applyTripChange(start, { type: "tick", item: "no-such-item", on: true }, ids()), start);
});

test("own items stop at the cap and the state is returned unchanged", () => {
  let state = emptyTrip();
  for (let i = 0; i < MAX_OWN; i++) state = applyTripChange(state, { type: "add", label: `item ${i}` }, ids());
  assert.equal(state.own.length, MAX_OWN);
  assert.equal(applyTripChange(state, { type: "add", label: "one too many" }, ids()), state);
});

test("shared data: the saved state has no skill tag", () => {
  const state = applyTripChange(emptyTrip(), { type: "add", label: "x" }, ids());
  assert.deepEqual(Object.keys(state).sort(), ["id", "own", "ticked"]);
});
