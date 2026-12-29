import assert from "node:assert/strict";
import { test } from "node:test";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { addWords, readWords } from "./words";

// words-store.ts reads the signed-in user from the request, so these tests drive the same
// per-user namespace and updater directly. Each test uses its own usernames.
const NAMESPACE = "linguistic-words";
const now = new Date("2026-01-01T00:00:00Z");
const hola = { language: "Spanish", text: "Hola", meaning: "Hello", source: "lesson" as const };

function addAs(username: string, word: typeof hola) {
  return updateUserData<unknown>(username, NAMESPACE, [], (raw) =>
    addWords(readWords(raw), [word], now, () => `${username}-${word.text}`),
  );
}

test("one user's saved words are not visible to another user", async () => {
  await addAs("ana.test", hola);
  const bob = readWords(await readUserData<unknown>("bob.test", NAMESPACE, []));
  assert.deepEqual(bob, []);
  const ana = readWords(await readUserData<unknown>("ana.test", NAMESPACE, []));
  assert.equal(ana.length, 1);
});

test("a user with nothing saved gets an empty list", async () => {
  assert.deepEqual(readWords(await readUserData<unknown>("cara.test", NAMESPACE, [])), []);
});

test("usernames that could leave the user folder are refused", async () => {
  for (const username of ["../ana", "..", ".", "a/b", ""]) {
    await assert.rejects(addAs(username, hola), /Invalid username/, `username ${JSON.stringify(username)}`);
  }
});
