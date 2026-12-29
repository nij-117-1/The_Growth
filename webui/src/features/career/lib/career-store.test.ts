/** Run via: node /tmp/opencode/run-test.cjs src/features/career/lib/career-store.test.ts (from webui/) */
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { EMPTY_CV, type Target } from "../types";
import { readCareer, updateCareer } from "./store";

const target = (id: string, role: string): Target => ({ id, role, skills: [] });

/** The file the store writes for one user, under the DATA_DIR set by the test runner. */
const fileFor = (username: string) => path.join(process.env.DATA_DIR ?? "", "user-data", username, "career.board.json");

test("empty state: a user who has never saved gets an empty board", async () => {
  assert.deepEqual(await readCareer("fake-new-user"), { targets: [], applications: [], cv: EMPTY_CV });
});

test("happy path: the owner reads back what they saved", async () => {
  await updateCareer("fake-owner", (doc) => ({ ...doc, targets: [target("t1", "Clerk")] }));
  const doc = await readCareer("fake-owner");
  assert.deepEqual(doc.targets.map((item) => item.role), ["Clerk"]);
});

test("owner scoping: one user's board is not visible to another user", async () => {
  await updateCareer("fake-alice", (doc) => ({ ...doc, cv: { ...doc.cv, name: "Alice Example" } }));
  const bob = await readCareer("fake-bob");
  assert.equal(bob.cv.name, "");
  assert.deepEqual(bob.targets, []);
});

test("owner scoping: a write for one user does not change another user's board", async () => {
  await updateCareer("fake-carol", (doc) => ({ ...doc, targets: [target("c1", "Carer")] }));
  await updateCareer("fake-dan", (doc) => ({ ...doc, targets: [target("d1", "Driver")] }));
  assert.deepEqual((await readCareer("fake-carol")).targets.map((item) => item.role), ["Carer"]);
  assert.deepEqual((await readCareer("fake-dan")).targets.map((item) => item.role), ["Driver"]);
});

test("error path: a failing update writes nothing", async () => {
  await updateCareer("fake-eve", (doc) => ({ ...doc, targets: [target("e1", "Editor")] }));
  await assert.rejects(
    updateCareer("fake-eve", () => {
      throw new Error("boom");
    }),
    /boom/,
  );
  assert.deepEqual((await readCareer("fake-eve")).targets.map((item) => item.role), ["Editor"]);
});

test("error path: a damaged file is never overwritten by a save", async () => {
  const name = "fake-frank";
  await fs.mkdir(path.dirname(fileFor(name)), { recursive: true });
  await fs.writeFile(fileFor(name), "{not json", "utf8");
  await assert.rejects(readCareer(name));
  await assert.rejects(updateCareer(name, (doc) => doc));
  assert.equal(await fs.readFile(fileFor(name), "utf8"), "{not json");
});

test("error path: a stored value that is not an object reads as an empty board", async () => {
  const name = "fake-grace";
  await fs.mkdir(path.dirname(fileFor(name)), { recursive: true });
  await fs.writeFile(fileFor(name), JSON.stringify("broken"), "utf8");
  assert.deepEqual(await readCareer(name), { targets: [], applications: [], cv: EMPTY_CV });
});

test("invalid input: usernames that could escape the user folder are refused", async () => {
  const bad = ["../fake-x", "a/b", "", ".", "..", "x".repeat(65), "has space"];
  for (const name of bad) {
    await assert.rejects(readCareer(name), /Invalid username/, `expected refusal for ${JSON.stringify(name)}`);
  }
});
