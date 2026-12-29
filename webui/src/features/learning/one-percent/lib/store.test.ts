// src/features/learning/one-percent/lib/store.test.ts
/**
 * Storage checks for "How to Be 1%" paths: owner scoping, ids, and rejected writes.
 * Runs through the test runner, which sets a temporary DATA_DIR.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { SESSION_MISSING, createSession, deleteSession, listSessions, readSession, updateSession } from "./store";
import type { OnePercentSession } from "../types";

const OWNER = "test-learner-a";
const OTHER = "test-learner-b";
const ID = "store-test-0001";

function session(overrides: Partial<OnePercentSession> = {}): OnePercentSession {
  return {
    id: ID,
    owner: OWNER,
    masterSubjectId: "subject-1",
    title: "Chess openings",
    form: {
      field: "Chess openings",
      current_level: "Beginner",
      goal: "",
      hours_per_week: "5",
      constraints: "",
    },
    messages: [{ id: "m1", role: "assistant", content: "Hello.", createdAt: "2026-12-01T10:00:00.000Z" }],
    coachSuggestsPlan: false,
    versions: [],
    practiceDays: [],
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    ...overrides,
  };
}

test("the owner can read back a path they created", async () => {
  await createSession(session());
  const read = await readSession(ID, OWNER);
  assert.equal(read?.title, "Chess openings");
  assert.equal(read?.owner, OWNER);
});

test("another learner cannot read, list, update or delete the path", async () => {
  await createSession(session({ id: "store-test-0002" }));
  assert.equal(await readSession("store-test-0002", OTHER), null);
  assert.equal((await listSessions(OTHER)).some((s) => s.id === "store-test-0002"), false);

  await assert.rejects(
    updateSession("store-test-0002", OTHER, (current) => ({ ...current, title: "Hijacked" })),
    { message: SESSION_MISSING },
  );
  await assert.rejects(deleteSession("store-test-0002", OTHER), { message: SESSION_MISSING });

  const still = await readSession("store-test-0002", OWNER);
  assert.equal(still?.title, "Chess openings", "the other learner's update must not be saved");
});

test("empty state: a learner with no paths lists nothing", async () => {
  assert.deepEqual(await listSessions("test-learner-with-no-paths"), []);
});

test("invalid or missing ids are treated as not found and never reach the file system", async () => {
  for (const bad of ["../etc/passwd", "short", "has space here", "", "a".repeat(65)]) {
    assert.equal(await readSession(bad, OWNER), null, `read of ${JSON.stringify(bad)}`);
    await assert.rejects(deleteSession(bad, OWNER), { message: SESSION_MISSING });
  }
});

test("updating a missing path reports that it was not found", async () => {
  await assert.rejects(
    updateSession("store-test-missing", OWNER, (current) => current),
    { message: SESSION_MISSING },
  );
});

test("an update that breaks the stored shape is rejected and nothing is written", async () => {
  await createSession(session({ id: "store-test-0003" }));
  await assert.rejects(
    updateSession("store-test-0003", OWNER, (current) => ({ ...current, title: "" })),
  );
  assert.equal((await readSession("store-test-0003", OWNER))?.title, "Chess openings");
});

test("a valid update is saved and the list is newest first", async () => {
  await createSession(session({ id: "store-test-0004", updatedAt: "2026-12-02T10:00:00.000Z" }));
  await createSession(session({ id: "store-test-0005", updatedAt: "2026-12-05T10:00:00.000Z" }));
  await updateSession("store-test-0004", OWNER, (current) => ({
    ...current,
    practiceDays: ["2026-12-03"],
    updatedAt: "2026-12-06T10:00:00.000Z",
  }));

  const ids = (await listSessions(OWNER)).map((s) => s.id);
  assert.deepEqual(ids.slice(0, 2), ["store-test-0004", "store-test-0005"]);
  assert.deepEqual((await readSession("store-test-0004", OWNER))?.practiceDays, ["2026-12-03"]);
});

test("the owner can delete a path, and it is gone afterwards", async () => {
  await createSession(session({ id: "store-test-0006" }));
  await deleteSession("store-test-0006", OWNER);
  assert.equal(await readSession("store-test-0006", OWNER), null);
});
