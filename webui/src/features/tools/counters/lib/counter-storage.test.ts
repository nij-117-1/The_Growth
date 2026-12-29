import { test } from "node:test";
import assert from "node:assert/strict";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { COUNTERS_NAMESPACE, normalizeCounterData } from "./counters";

// Fake accounts only. The runner points DATA_DIR at a temp folder that is removed afterwards.
const ALICE = "alice-test";
const BOB = "bob-test";

const sample = normalizeCounterData({
  counters: [{ id: "c1", name: "Water", target: 8, count: 3, createdAt: "2026-12-01T09:00:00.000Z", period: "none" }],
});

test("empty state: a user with no saved counters gets the fallback", async () => {
  assert.equal(await readUserData<unknown>(ALICE, COUNTERS_NAMESPACE, null), null);
});

test("happy path: saved counters are read back for the same user", async () => {
  await writeUserData(ALICE, COUNTERS_NAMESPACE, sample);
  assert.deepEqual(await readUserData(ALICE, COUNTERS_NAMESPACE, null), sample);
});

test("owner scoping: another user cannot see these counters", async () => {
  await writeUserData(ALICE, COUNTERS_NAMESPACE, sample);
  assert.equal(await readUserData<unknown>(BOB, COUNTERS_NAMESPACE, null), null);
});

test("owner scoping: writing as one user does not change another user's counters", async () => {
  await writeUserData(ALICE, COUNTERS_NAMESPACE, sample);
  await writeUserData(BOB, COUNTERS_NAMESPACE, normalizeCounterData({ counters: [] }));
  assert.deepEqual(await readUserData(ALICE, COUNTERS_NAMESPACE, null), sample);
});

test("error path: a username that could escape the user folder is rejected", async () => {
  for (const name of ["../evil", "..", ".", "a/b", ""]) {
    await assert.rejects(writeUserData(name, COUNTERS_NAMESPACE, sample), /Invalid username/, `username ${JSON.stringify(name)}`);
  }
});
