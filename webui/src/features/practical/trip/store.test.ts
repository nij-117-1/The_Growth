/**
 * Tests for how the trip checklist is stored per user and how its completion feeds the activity log.
 * The server action needs a signed-in request, so these tests call the same stores it uses.
 * Run from webui/ with: node /tmp/opencode/run-test.cjs src/features/practical/trip/store.test.ts
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { readActivity, recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { SECTIONS, allIds, isComplete, type TripState } from "./list";
import { applyTripChange, emptyTrip } from "./reducer";

const NAMESPACE = "trip-checklist";
const ids = () => { let n = 0; return () => `t-${++n}`; };
const alice = "alice-example";
const bob = "bob-example";

async function apply(user: string, change: Parameters<typeof applyTripChange>[1]) {
  return updateUserData<TripState>(user, NAMESPACE, emptyTrip(), (s) => applyTripChange(s, change, ids()));
}

test("empty state: a user with no saved trip gets an empty checklist", async () => {
  const state = await readUserData<TripState>("nobody-example", NAMESPACE, emptyTrip());
  assert.deepEqual(state, emptyTrip());
});

test("owner scoping: one user's ticks and own items are not visible to another user", async () => {
  await apply(alice, { type: "add", label: "alice only" });
  await apply(alice, { type: "tick", item: SECTIONS[0].items[0].id, on: true });
  const bobState = await readUserData<TripState>(bob, NAMESPACE, emptyTrip());
  assert.deepEqual(bobState.own, []);
  assert.deepEqual(bobState.ticked, []);
  const aliceState = await readUserData<TripState>(alice, NAMESPACE, emptyTrip());
  assert.equal(aliceState.own[0].label, "alice only");
});

test("error path: a username that could escape the user folder is rejected", async () => {
  await assert.rejects(readUserData("../other", NAMESPACE, emptyTrip()), /Invalid username/);
  await assert.rejects(apply("..", { type: "reset" }), /Invalid username/);
});

test("error path: a failing updater writes nothing", async () => {
  const user = "carol-example";
  await assert.rejects(
    updateUserData<TripState>(user, NAMESPACE, emptyTrip(), () => { throw new Error("boom"); }),
    /boom/,
  );
  assert.deepEqual(await readUserData<TripState>(user, NAMESPACE, emptyTrip()), emptyTrip());
});

test("activity: completing every item records one trip entry; unticking removes it", async () => {
  const user = "dave-example";
  const key = "tools:trip:done-1";
  let state: TripState = { id: "done-1", ticked: [], own: [] };
  for (const id of allIds(state)) state = applyTripChange(state, { type: "tick", item: id, on: true }, ids());
  assert.equal(isComplete(state), true);
  assert.equal(await recordActivity(user, [{ key, day: "2026-12-01", at: "2026-12-01T10:00:00.000Z", source: "tools", area: "life", proof: "self", label: "Trip checklist completed" }]), true);
  assert.equal((await readActivity(user)).filter((e) => e.key === key).length, 1);

  assert.equal(await removeActivity(user, [key]), true);
  assert.equal((await readActivity(user)).filter((e) => e.key === key).length, 0);
});

test("activity: recording the same completion twice keeps one entry", async () => {
  const user = "erin-example";
  const entry = { key: "tools:trip:same", day: "2026-12-02", at: "2026-12-02T10:00:00.000Z", source: "tools", area: "life", proof: "self", label: "Trip checklist completed" } as const;
  await recordActivity(user, [entry]);
  await recordActivity(user, [entry]);
  assert.equal((await readActivity(user)).filter((e) => e.key === "tools:trip:same").length, 1);
});
