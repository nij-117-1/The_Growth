import test from "node:test";
import assert from "node:assert/strict";
import { writeUserData } from "@/features/user-data/lib/user-data-store";
import { PATH_NAMESPACES } from "../../lib/store";
import type { SavedFeedback } from "../types";
import { readSaved, updateSaved } from "./store";

const record = (id: string, pathId = "p1"): SavedFeedback => ({
  id,
  pathId,
  title: `Situation ${id}`,
  wentWell: "Asked a clear question.",
  changeOne: "Say the ask in the first sentence.",
  betterLine: "Can we agree on the date today?",
  createdAt: "2026-03-01T10:00:00.000Z",
});

test("a new user has no saved feedback", async () => {
  assert.deepEqual(await readSaved("store-empty-user"), []);
});

test("saved feedback is stored newest first and read back", async () => {
  await updateSaved("store-ada", (list) => [record("a1"), ...list]);
  await updateSaved("store-ada", (list) => [record("a2"), ...list]);
  assert.deepEqual((await readSaved("store-ada")).map((item) => item.id), ["a2", "a1"]);
});

test("one user never sees another user's feedback", async () => {
  await updateSaved("store-grace", () => [record("g1")]);
  assert.deepEqual(await readSaved("store-linus"), []);
  assert.deepEqual((await readSaved("store-grace")).map((item) => item.id), ["g1"]);
});

test("damaged records are dropped on read, not returned", async () => {
  await writeUserData("store-damaged", PATH_NAMESPACES.situations, [record("ok"), { id: "bad" }, "junk", null]);
  assert.deepEqual((await readSaved("store-damaged")).map((item) => item.id), ["ok"]);
});

test("a stored value that is not a list reads as empty", async () => {
  await writeUserData("store-object", PATH_NAMESPACES.situations, { id: "not-a-list" });
  assert.deepEqual(await readSaved("store-object"), []);
});

test("deleting one record keeps the others", async () => {
  await updateSaved("store-delete", () => [record("d1"), record("d2")]);
  await updateSaved("store-delete", (list) => list.filter((item) => item.id !== "d1"));
  assert.deepEqual((await readSaved("store-delete")).map((item) => item.id), ["d2"]);
});

test("a failing update writes nothing", async () => {
  await updateSaved("store-atomic", () => [record("keep")]);
  await assert.rejects(
    updateSaved("store-atomic", () => {
      throw new Error("boom");
    }),
    /boom/,
  );
  assert.deepEqual((await readSaved("store-atomic")).map((item) => item.id), ["keep"]);
});

test("a username that could escape the user folder is refused", async () => {
  for (const name of ["../store-escape", "a/b", "..", ""]) {
    await assert.rejects(readSaved(name), /Invalid username/, name);
  }
});
