import assert from "node:assert/strict";
import { test } from "node:test";
import { readMaths, saveMaths } from "./store";
import { TOPICS } from "./topics";

// Usernames are fake. DATA_DIR is a temp folder set by the test runner.
const alice = "test-alice-maths";
const bob = "test-bob-maths";

test("empty state: a user with no saved maths gets a fresh, unplaced start", async () => {
  const fresh = await readMaths("test-nobody-maths");
  assert.equal(fresh.placed, false);
  assert.deepEqual(fresh.review, {});
  for (const topic of TOPICS) assert.equal(fresh.topics[topic].answered, 0);
});

test("a saved round is read back for the same user", async () => {
  const saved = await saveMaths(alice, [{ topic: "addsub", level: 2, correct: true }, { topic: "percent", level: 1, correct: false }], true);
  assert.equal(saved.placed, true);
  assert.equal(saved.topics.addsub.level, 2);

  const read = await readMaths(alice);
  assert.deepEqual(read, saved);
  assert.equal(read.review["percent:1"].box, 0);
});

test("owner scoping: one user's progress never shows for another user", async () => {
  await saveMaths(alice, [{ topic: "ratio", level: 3, correct: false }], false);
  const bobs = await readMaths(bob);
  assert.equal(bobs.placed, false);
  assert.equal(bobs.topics.ratio.answered, 0);
  assert.equal(bobs.review["ratio:3"], undefined);

  const alices = await readMaths(alice);
  assert.equal(alices.topics.ratio.answered, 1);
});

test("a later round adds to the saved progress instead of replacing it", async () => {
  const user = "test-carol-maths";
  await saveMaths(user, [{ topic: "data", level: 1, correct: true }], true);
  const next = await saveMaths(user, [{ topic: "data", level: 1, correct: true }], false);
  assert.equal(next.topics.data.answered, 2);
  assert.equal(next.placed, true);
});

test("error path: a username that could escape the user folder is refused", async () => {
  for (const name of ["../x", "a/b", "..", ""]) {
    await assert.rejects(readMaths(name), JSON.stringify(name));
    await assert.rejects(saveMaths(name, [{ topic: "addsub", level: 1, correct: true }], false), JSON.stringify(name));
  }
});
