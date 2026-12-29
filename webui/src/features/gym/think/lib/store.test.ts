/** Checks the Think progress store: each user's results stay with that user, and bad usernames are refused. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { addResult, clearProgress, readProgress } from "./store";

test("owner scoping: a result saved by one user does not change another user's progress", async () => {
  const alice = "alice-focus-test";
  const bob = "bob-focus-test";
  await clearProgress(alice);
  await clearProgress(bob);
  await addResult(alice, "focus", true);
  await addResult(alice, "focus", true);
  const aliceProgress = await readProgress(alice);
  const bobProgress = await readProgress(bob);
  assert.equal(aliceProgress.focus.answered, 2);
  assert.equal(aliceProgress.focus.level, 2);
  assert.equal(bobProgress.focus.answered, 0);
  assert.equal(bobProgress.focus.level, 1);
});

test("empty state: a user with no saved results gets the starting levels", async () => {
  const progress = await readProgress("new-user-focus-test");
  for (const skill of ["logic", "spatial", "number", "focus"] as const) {
    assert.equal(progress[skill].level, 1, skill);
    assert.equal(progress[skill].answered, 0, skill);
  }
});

test("error path: a username that could escape the user's folder is refused", async () => {
  for (const name of ["../other", "a/b", "..", ""]) {
    await assert.rejects(addResult(name, "focus", true), name);
    await assert.rejects(readProgress(name), name);
  }
});
