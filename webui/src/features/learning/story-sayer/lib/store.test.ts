/**
 * Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/learning/story-sayer/lib/store.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { StoryThread } from "../types";
import { changeThread, getThread, insertThread, listThreads } from "./store";

const PY = "subject-python";
const GO = "subject-go";
const pythonScope: MasterSubjectScope = { activeId: PY, legacyId: PY };
const goScope: MasterSubjectScope = { activeId: GO, legacyId: PY };

function thread(id: string, masterSubjectId: string, updatedAt = "2026-12-01T00:00:00.000Z"): StoryThread {
  return {
    id,
    masterSubjectId,
    title: `Story ${id}`,
    style: "Science fiction",
    chapters: [],
    sched: { intervalDays: 1, ease: 2.5, repetitions: 0, lapses: 0 },
    dueAt: "2026-12-02T00:00:00.000Z",
    lastReviewedAt: null,
    createdAt: updatedAt,
    updatedAt,
  };
}

// Each test uses its own owner so the shared temp DATA_DIR never leaks state between tests.
let owners = 0;
const freshOwner = () => `owner-${++owners}`;

test("empty state: a new learner has no stories", async () => {
  assert.deepEqual(await listThreads(freshOwner(), pythonScope), []);
  assert.equal(await getThread(freshOwner(), pythonScope, "missing"), null);
});

test("happy path: an inserted story is listed and can be read by id", async () => {
  const owner = freshOwner();
  await insertThread(owner, thread("a", PY), 10);
  assert.deepEqual((await listThreads(owner, pythonScope)).map((t) => t.id), ["a"]);
  assert.equal((await getThread(owner, pythonScope, "a"))?.title, "Story a");
});

test("owner scope: one learner's stories are never listed for another", async () => {
  const alice = freshOwner();
  const bob = freshOwner();
  await insertThread(alice, thread("alice-story", PY), 10);
  assert.deepEqual(await listThreads(bob, pythonScope), []);
  assert.equal(await getThread(bob, pythonScope, "alice-story"), null);
});

test("skill scope: a story under another subject is hidden from the active one", async () => {
  const owner = freshOwner();
  await insertThread(owner, thread("py", PY), 10);
  await insertThread(owner, thread("go", GO), 10);
  assert.deepEqual((await listThreads(owner, goScope)).map((t) => t.id), ["go"]);
  assert.equal(await getThread(owner, goScope, "py"), null);
});

test("boundary: the story limit allows exactly the limit and refuses one more", async () => {
  const owner = freshOwner();
  await insertThread(owner, thread("1", PY), 2);
  await insertThread(owner, thread("2", PY), 2);
  await assert.rejects(insertThread(owner, thread("3", PY), 2), /You have 2 stories/);
  assert.equal((await listThreads(owner, pythonScope)).length, 2);
});

test("happy path: a change is saved and returned", async () => {
  const owner = freshOwner();
  await insertThread(owner, thread("r", PY), 10);
  const saved = await changeThread(owner, pythonScope, "r", (t) => ({ ...t, title: "Renamed" }));
  assert.equal(saved?.title, "Renamed");
  assert.equal((await getThread(owner, pythonScope, "r"))?.title, "Renamed");
});

test("delete: returning null removes the story from storage", async () => {
  const owner = freshOwner();
  await insertThread(owner, thread("d", PY), 10);
  assert.equal(await changeThread(owner, pythonScope, "d", () => null), null);
  assert.deepEqual(await listThreads(owner, pythonScope), []);
});

test("error path: a change to another subject's story throws and writes nothing", async () => {
  const owner = freshOwner();
  await insertThread(owner, thread("py", PY), 10);
  await assert.rejects(changeThread(owner, goScope, "py", () => null), /no longer exists/);
  assert.equal((await getThread(owner, pythonScope, "py"))?.id, "py");
});

test("error path: a change that throws leaves the stored story as it was", async () => {
  const owner = freshOwner();
  await insertThread(owner, thread("keep", PY), 10);
  await assert.rejects(
    changeThread(owner, pythonScope, "keep", () => {
      throw new Error("The chapter changed in another tab.");
    }),
    /another tab/,
  );
  assert.equal((await getThread(owner, pythonScope, "keep"))?.title, "Story keep");
});

test("security: an owner name that could escape the data folder is refused", async () => {
  for (const bad of ["../other", "a/b", "..", ""]) {
    await assert.rejects(listThreads(bad, pythonScope), /Invalid username/, `owner ${JSON.stringify(bad)}`);
  }
});
