// Per-user check-in history: empty state, retry safety, clearing, and owner scoping.
import { test } from "node:test";
import assert from "node:assert/strict";
import { addCheck, clearChecks, readChecks, readLatestCheck } from "./store";
import type { Scores } from "./check";

const scores = (over: Partial<Scores> = {}): Scores => ({
  words: { correct: 9, total: 12 },
  span: 6,
  speed: { correct: 40, total: 42 },
  reasoning: { correct: 4, total: 6 },
  ...over,
});

test("a new user has no history and no latest check", async () => {
  assert.deepEqual(await readChecks("checkin_empty"), []);
  assert.equal(await readLatestCheck("checkin_empty"), null);
});

test("saving a check stores it, and the same id saved again adds nothing", async () => {
  const user = "checkin_retry_user";
  const first = await addCheck(user, "check-0001-aaaa", scores());
  assert.equal(first.added, true);
  assert.equal(first.history.length, 1);

  const retry = await addCheck(user, "check-0001-aaaa", scores({ span: 9 }));
  assert.equal(retry.added, false);
  assert.equal(retry.history.length, 1);
  assert.equal(retry.history[0].span, 6, "the first saved result is kept, not overwritten");

  assert.equal((await readChecks(user)).length, 1);
});

test("history is returned oldest first and the latest check is the last one saved", async () => {
  const user = "checkin_order_user";
  await addCheck(user, "check-0002-aaaa", scores({ span: 5 }));
  await addCheck(user, "check-0002-bbbb", scores({ span: 7 }));
  const list = await readChecks(user);
  assert.deepEqual(list.map((r) => r.span), [5, 7]);
  assert.equal((await readLatestCheck(user))?.span, 7);
});

test("one user's checks are never visible to another user", async () => {
  await addCheck("checkin_alice", "check-alice-0001", scores({ span: 8 }));
  assert.deepEqual(await readChecks("checkin_bob"), []);
  assert.equal(await readLatestCheck("checkin_bob"), null);

  await clearChecks("checkin_bob");
  assert.equal((await readChecks("checkin_alice")).length, 1, "clearing bob's history leaves alice's alone");
});

test("clearing removes the whole history for that user only", async () => {
  const user = "checkin_clear_user";
  await addCheck(user, "check-clear-0001", scores());
  await addCheck(user, "check-clear-0002", scores());
  await clearChecks(user);
  assert.deepEqual(await readChecks(user), []);
  assert.equal(await readLatestCheck(user), null);
});

test("usernames that could escape the user folder are rejected", async () => {
  for (const bad of ["../escape", "a/b", "..", ""]) {
    await assert.rejects(readChecks(bad), `read should reject ${JSON.stringify(bad)}`);
  }
});
