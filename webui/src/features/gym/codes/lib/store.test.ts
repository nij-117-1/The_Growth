/** Checks the Codebreaker and Signal Desk stores: each user's results stay with that user, and a case or set counts once. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { addOutcome, addSignalSet, readCodeProgress, readSignalRecord } from "./store";
import type { Outcome } from "./progress";

const win = (id: string): Outcome => ({ id, kind: "caesar", level: 1, identified: true, solved: true, hints: 0 });
const perfect = { hits: 4, misses: 0, falseAlarms: 0, cleared: 4 };

test("empty state: a user with no saved results gets level 1 and empty records", async () => {
  const progress = await readCodeProgress("new-user-codes-test");
  assert.equal(progress.level, 1);
  assert.deepEqual(progress.kinds, {});
  const record = await readSignalRecord("new-user-codes-test");
  assert.deepEqual(record, { hits: 0, misses: 0, falseAlarms: 0, cleared: 0, done: [] });
});

test("owner scoping: a case or set saved by one user does not change another user's data", async () => {
  const alice = "alice-codes-test";
  const bob = "bob-codes-test";
  await addOutcome(alice, win("alice-case-1"));
  await addSignalSet(alice, "alice-set-1", perfect);

  const bobProgress = await readCodeProgress(bob);
  assert.equal(bobProgress.kinds.caesar, undefined);
  assert.deepEqual(bobProgress.done, []);
  const bobRecord = await readSignalRecord(bob);
  assert.equal(bobRecord.hits, 0);
  assert.deepEqual(bobRecord.done, []);

  const aliceProgress = await readCodeProgress(alice);
  assert.deepEqual(aliceProgress.kinds.caesar, { tried: 1, identified: 1, solved: 1 });
  const aliceRecord = await readSignalRecord(alice);
  assert.equal(aliceRecord.hits, 4);
});

test("a case counts once: a repeated submission is not counted again", async () => {
  const user = "repeat-codes-test";
  const first = await addOutcome(user, win("same-case"));
  const second = await addOutcome(user, win("same-case"));
  assert.equal(first.counted, true);
  assert.equal(second.counted, false);
  assert.deepEqual(second.progress.kinds.caesar, { tried: 1, identified: 1, solved: 1 });
});

test("a signal set counts once: a repeated submission is not added twice", async () => {
  const user = "repeat-signals-test";
  const first = await addSignalSet(user, "same-set", perfect);
  const second = await addSignalSet(user, "same-set", perfect);
  assert.equal(first.counted, true);
  assert.equal(second.counted, false);
  assert.equal(second.record.hits, 4);
});

test("error path: a username that could escape the user's folder is refused", async () => {
  for (const name of ["../other", "a/b", "..", ""]) {
    await assert.rejects(addOutcome(name, win("x")), name);
    await assert.rejects(readCodeProgress(name), name);
    await assert.rejects(addSignalSet(name, "x", perfect), name);
    await assert.rejects(readSignalRecord(name), name);
  }
});
