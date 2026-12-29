/** Checks the focus session store: each user's sessions stay with that user, and bad usernames are refused. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { FOCUS_LIMIT } from "./focus";
import { readFocus, updateFocus } from "./store";

const session = (id: string) => ({ id, at: "2026-03-01T10:00:00.000Z", task: "Read chapter 3", minutes: 25, distractions: 2, went: "good" as const });

test("owner scoping: sessions saved by one user are not visible to another user", async () => {
  await updateFocus("alice-focus-store", (list) => [session("alice-0001"), ...list]);
  const alice = await readFocus("alice-focus-store");
  const bob = await readFocus("bob-focus-store");
  assert.deepEqual(alice.map((s) => s.id), ["alice-0001"]);
  assert.deepEqual(bob, []);
});

test("empty state: a user with no sessions gets an empty list", async () => {
  assert.deepEqual(await readFocus("new-user-focus-store"), []);
});

test("newest first: updates keep the order the updater returns", async () => {
  const user = "order-focus-store";
  await updateFocus(user, (list) => [session("order-0001"), ...list]);
  await updateFocus(user, (list) => [session("order-0002"), ...list]);
  assert.deepEqual((await readFocus(user)).map((s) => s.id), ["order-0002", "order-0001"]);
});

test("stored data is cleaned on write: invalid entries are dropped and the list is capped", async () => {
  const user = "clean-focus-store";
  await updateFocus(user, () => [session("clean-0001"), { ...session("clean-0002"), went: "great" } as never]);
  assert.deepEqual((await readFocus(user)).map((s) => s.id), ["clean-0001"]);
  await updateFocus(user, () => Array.from({ length: FOCUS_LIMIT + 5 }, (_, i) => session(`cap-${String(i).padStart(4, "0")}`)));
  assert.equal((await readFocus(user)).length, FOCUS_LIMIT);
});

test("error path: a username that could escape the user's folder is refused", async () => {
  for (const name of ["../other", "a/b", "..", "."]) {
    await assert.rejects(readFocus(name), name);
    await assert.rejects(updateFocus(name, (list) => list), name);
  }
});
