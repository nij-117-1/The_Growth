import { test } from "node:test";
import assert from "node:assert/strict";
import { readAttempts, updateAttempts } from "./store";
import type { Attempt } from "../types";

const attempt = (id: string, createdAt: string, overrides: Partial<Attempt> = {}): Attempt => ({
  id,
  exerciseId: "think-argument",
  app: "think",
  field: "",
  prompt: "Standing desks",
  response: "The weak part is the sample size.",
  feedback: null,
  createdAt,
  updatedAt: createdAt,
  ...overrides,
});

test("a new user has no attempts", async () => {
  assert.deepEqual(await readAttempts("ana-empty"), []);
});

test("saved attempts are read back newest first", async () => {
  await updateAttempts("ben-order", () => [attempt("a1", "2026-03-01T10:00:00.000Z"), attempt("a2", "2026-03-02T10:00:00.000Z")]);
  const list = await readAttempts("ben-order");
  assert.deepEqual(list.map((item) => item.id), ["a2", "a1"]);
});

test("one user's attempts are never visible to another user", async () => {
  await updateAttempts("cara-owner", () => [attempt("secret", "2026-04-01T09:00:00.000Z", { response: "Private reasoning" })]);
  assert.deepEqual(await readAttempts("dev-other"), []);
  assert.equal((await readAttempts("cara-owner")).length, 1);
});

test("a write by one user does not change another user's list", async () => {
  await updateAttempts("eli-a", () => [attempt("e1", "2026-05-01T09:00:00.000Z")]);
  await updateAttempts("fay-b", () => []);
  assert.deepEqual((await readAttempts("eli-a")).map((item) => item.id), ["e1"]);
});

test("unsafe usernames are rejected before any file is touched", async () => {
  for (const username of ["../escape", "a/b", "..", ".", ""]) {
    await assert.rejects(readAttempts(username), JSON.stringify(username));
    await assert.rejects(updateAttempts(username, (list) => list), JSON.stringify(username));
  }
});

test("malformed records are not written back to the file", async () => {
  await updateAttempts("gus-junk", () => [attempt("good", "2026-06-01T09:00:00.000Z")]);
  // The store normalises what the updater returns, so a malformed record is never written back.
  const after = await updateAttempts("gus-junk", (list) => [...list, { id: 7, exerciseId: "x" } as unknown as Attempt]);
  assert.deepEqual(after.map((item) => item.id), ["good"]);
});
