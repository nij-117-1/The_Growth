import { test } from "node:test";
import assert from "node:assert/strict";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { createPromise, normalizePromises, PROMISE_NAMESPACE } from "@/features/promise-land/lib/promises";
import type { PromiseDocument } from "@/features/promise-land/types";

// These mirror the read-modify-write steps in features/promise-land/actions.ts. The action
// itself needs a signed-in request, so the store behaviour is tested here with fake users.
const NOW = new Date("2026-12-29T10:00:00.000Z");

const add = (username: string, text: string) =>
  updateUserData<PromiseDocument>(username, PROMISE_NAMESPACE, { items: [] }, (current) => ({
    items: [createPromise({ text, kind: "goal", dueDate: null, now: NOW }), ...normalizePromises(current.items)],
  }));

const listFor = async (username: string) =>
  normalizePromises((await readUserData<{ items?: unknown }>(username, PROMISE_NAMESPACE, { items: [] })).items);

test("empty state: a user with no saved document sees an empty list", async () => {
  assert.deepEqual(await listFor("ada.example.user"), []);
});

test("owner scoping: one user's promises are not visible to another user", async () => {
  await add("ada.example.user", "Ada's goal");
  await add("ben.example.user", "Ben's promise");
  const ada = await listFor("ada.example.user");
  const ben = await listFor("ben.example.user");
  assert.deepEqual(ada.map((entry) => entry.text), ["Ada's goal"]);
  assert.deepEqual(ben.map((entry) => entry.text), ["Ben's promise"]);
});

test("error path: an update for a missing item throws and writes nothing", async () => {
  await add("cara.example.user", "Keep me");
  const before = await listFor("cara.example.user");
  await assert.rejects(
    updateUserData<PromiseDocument>("cara.example.user", PROMISE_NAMESPACE, { items: [] }, (current) => {
      const items = normalizePromises(current.items);
      if (!items.some((entry) => entry.id === "no-such-id")) throw new Error("That item no longer exists. Refresh the page.");
      return { items };
    }),
    /no longer exists/,
  );
  assert.deepEqual(await listFor("cara.example.user"), before);
});

test("error path: a username that could escape the data folder is rejected", async () => {
  for (const username of ["../ada", "..", ".", "a/b", ""]) {
    await assert.rejects(readUserData(username, PROMISE_NAMESPACE, { items: [] }), /Invalid username/, username);
  }
});

test("error path: a damaged stored file is not overwritten by a read", async () => {
  // A damaged file must throw, so a later write cannot silently replace it.
  await add("dee.example.user", "Before damage");
  const { promises: fs } = await import("node:fs");
  const path = await import("node:path");
  const dataDir = process.env.DATA_DIR as string;
  const file = path.join(dataDir, "user-data", "dee.example.user", `${PROMISE_NAMESPACE}.json`);
  await fs.writeFile(file, "{not json", "utf8");
  await assert.rejects(readUserData("dee.example.user", PROMISE_NAMESPACE, { items: [] }));
  assert.equal(await fs.readFile(file, "utf8"), "{not json");
});
