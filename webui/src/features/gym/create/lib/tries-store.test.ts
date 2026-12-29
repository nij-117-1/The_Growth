import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_TRIES } from "./tries";
import { readTries, updateTries } from "./store";

// addTryAction passes the signed-in username to updateTries(). These tests use the same
// per-user store directly, with usernames that only exist in this file.
const addTry = (username: string, idea: string) =>
  updateTries(username, (list) => [{ id: `${username}-${idea}`, at: "2026-12-27T10:00:00.000Z", idea, happened: "" }, ...list]);

test("one user's tries are not visible to another user", async () => {
  await addTry("ivy.test", "soup for one");
  assert.deepEqual(await readTries("sam.test"), []);
  const ivy = await readTries("ivy.test");
  assert.deepEqual(ivy.map((item) => item.idea), ["soup for one"]);
});

test("a user with no tries gets an empty list", async () => {
  assert.deepEqual(await readTries("nora.test"), []);
});

test("tries are kept newest first and capped at MAX_TRIES", async () => {
  for (let i = 0; i < MAX_TRIES + 3; i += 1) {
    await updateTries("cap.test", (list) => [{ id: String(i), at: "2026-12-27T10:00:00.000Z", idea: `idea ${i}`, happened: "" }, ...list].slice(0, MAX_TRIES));
  }
  const list = await readTries("cap.test");
  assert.equal(list.length, MAX_TRIES);
  assert.equal(list[0].idea, `idea ${MAX_TRIES + 2}`);
});

test("usernames that could leave the user folder are refused", async () => {
  for (const username of ["../ivy", "..", "a/b", ""]) {
    await assert.rejects(addTry(username, "x"), /Invalid username/, JSON.stringify(username));
  }
});
