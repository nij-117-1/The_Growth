/**
 * Tests for the saved jokes store: owner and master-subject scoping, delete rules, and the
 * damaged-file guard. Uses the DATA_DIR set by the runner. Run with:
 *   node /tmp/opencode/run-test.cjs src/features/practice/joke-coach/lib/saved-db.test.ts
 */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import { dataPath } from "@/lib/data-dir";
import { UserFacingError } from "@/lib/action-result";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { SavedJoke } from "../types";
import { deleteSavedJoke, insertSavedJoke, listSavedJokes } from "./saved-db";

const DB = dataPath("joke-coach-saved.json");
const ALICE = "alice@example.com";
const BOB = "bob@example.com";
const SUBJECT_A = "subject-a";
const SUBJECT_B = "subject-b";
const scopeA: MasterSubjectScope = { activeId: SUBJECT_A, legacyId: SUBJECT_A };
const scopeB: MasterSubjectScope = { activeId: SUBJECT_B, legacyId: SUBJECT_A };

function joke(id: string, owner: string, masterSubjectId: string | null, createdAt: string): SavedJoke {
  return {
    id,
    owner,
    masterSubjectId,
    createdAt,
    source: "own",
    setup: "Setup",
    punchline: "Punchline",
    joke: `Joke ${id}`,
  };
}

beforeEach(async () => {
  await fs.rm(DB, { force: true });
});

test("empty state: no file means no saved jokes", async () => {
  assert.deepEqual(await listSavedJokes(ALICE, scopeA), []);
});

test("happy path: a saved joke is listed for its owner and subject", async () => {
  await insertSavedJoke(joke("j1", ALICE, SUBJECT_A, "2026-12-01T10:00:00.000Z"));
  const listed = await listSavedJokes(ALICE, scopeA);
  assert.deepEqual(
    listed.map((j) => j.id),
    ["j1"],
  );
});

test("owner scoping: another user's jokes are never listed", async () => {
  await insertSavedJoke(joke("alice-1", ALICE, SUBJECT_A, "2026-12-01T10:00:00.000Z"));
  await insertSavedJoke(joke("bob-1", BOB, SUBJECT_A, "2026-12-02T10:00:00.000Z"));
  assert.deepEqual(
    (await listSavedJokes(ALICE, scopeA)).map((j) => j.id),
    ["alice-1"],
  );
  assert.deepEqual(
    (await listSavedJokes(BOB, scopeA)).map((j) => j.id),
    ["bob-1"],
  );
});

test("subject scoping: jokes from another master subject are hidden", async () => {
  await insertSavedJoke(joke("in-a", ALICE, SUBJECT_A, "2026-12-01T10:00:00.000Z"));
  await insertSavedJoke(joke("in-b", ALICE, SUBJECT_B, "2026-12-02T10:00:00.000Z"));
  assert.deepEqual(
    (await listSavedJokes(ALICE, scopeA)).map((j) => j.id),
    ["in-a"],
  );
  assert.deepEqual(
    (await listSavedJokes(ALICE, scopeB)).map((j) => j.id),
    ["in-b"],
  );
});

test("legacy: an untagged joke belongs to the oldest subject, not the active one", async () => {
  await insertSavedJoke(joke("legacy", ALICE, null, "2026-11-01T10:00:00.000Z"));
  assert.deepEqual(
    (await listSavedJokes(ALICE, scopeA)).map((j) => j.id),
    ["legacy"],
  );
  assert.deepEqual(await listSavedJokes(ALICE, scopeB), []);
});

test("boundary: with no active subject nothing is listed", async () => {
  await insertSavedJoke(joke("j1", ALICE, SUBJECT_A, "2026-12-01T10:00:00.000Z"));
  assert.deepEqual(await listSavedJokes(ALICE, { activeId: null, legacyId: SUBJECT_A }), []);
});

test("ordering: newest saved joke comes first", async () => {
  await insertSavedJoke(joke("old", ALICE, SUBJECT_A, "2026-12-01T10:00:00.000Z"));
  await insertSavedJoke(joke("new", ALICE, SUBJECT_A, "2026-12-03T10:00:00.000Z"));
  await insertSavedJoke(joke("mid", ALICE, SUBJECT_A, "2026-12-02T10:00:00.000Z"));
  assert.deepEqual(
    (await listSavedJokes(ALICE, scopeA)).map((j) => j.id),
    ["new", "mid", "old"],
  );
});

test("delete: the owner can delete their joke in the active subject", async () => {
  await insertSavedJoke(joke("j1", ALICE, SUBJECT_A, "2026-12-01T10:00:00.000Z"));
  assert.equal(await deleteSavedJoke("j1", ALICE, scopeA), true);
  assert.deepEqual(await listSavedJokes(ALICE, scopeA), []);
});

test("delete: another user cannot delete someone else's joke", async () => {
  await insertSavedJoke(joke("j1", ALICE, SUBJECT_A, "2026-12-01T10:00:00.000Z"));
  assert.equal(await deleteSavedJoke("j1", BOB, scopeA), false);
  assert.deepEqual(
    (await listSavedJokes(ALICE, scopeA)).map((j) => j.id),
    ["j1"],
  );
});

test("delete: a joke cannot be deleted from a subject it does not belong to", async () => {
  await insertSavedJoke(joke("j1", ALICE, SUBJECT_A, "2026-12-01T10:00:00.000Z"));
  assert.equal(await deleteSavedJoke("j1", ALICE, scopeB), false);
  assert.equal((await listSavedJokes(ALICE, scopeA)).length, 1);
});

test("delete: an unknown id returns false and leaves other jokes alone", async () => {
  await insertSavedJoke(joke("j1", ALICE, SUBJECT_A, "2026-12-01T10:00:00.000Z"));
  assert.equal(await deleteSavedJoke("missing", ALICE, scopeA), false);
  assert.equal((await listSavedJokes(ALICE, scopeA)).length, 1);
});

test("damaged file: reads throw a readable message and the file is left as it was", async () => {
  await fs.writeFile(DB, "{not json", "utf8");
  await assert.rejects(listSavedJokes(ALICE, scopeA), (error: unknown) => {
    assert.ok(error instanceof UserFacingError);
    assert.match(error.message, /damaged/);
    return true;
  });
  await assert.rejects(insertSavedJoke(joke("j1", ALICE, SUBJECT_A, "2026-12-01T10:00:00.000Z")), UserFacingError);
  await assert.rejects(deleteSavedJoke("j1", ALICE, scopeA), UserFacingError);
  assert.equal(await fs.readFile(DB, "utf8"), "{not json");
});

test("wrong shape: a file without a jokes list is never overwritten", async () => {
  await fs.writeFile(DB, JSON.stringify({ items: [] }), "utf8");
  await assert.rejects(insertSavedJoke(joke("j1", ALICE, SUBJECT_A, "2026-12-01T10:00:00.000Z")), /unexpected shape/);
  assert.equal(await fs.readFile(DB, "utf8"), JSON.stringify({ items: [] }));
});
