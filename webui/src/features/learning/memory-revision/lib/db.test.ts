// src/features/learning/memory-revision/lib/db.test.ts
/**
 * Store tests for saved memory sets: owner and skill scoping, the empty state, and the
 * error path (an unreadable file is never overwritten). Uses a temporary DATA_DIR, so no
 * real user data is touched. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/memory-revision/lib/db.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import path from "node:path";
import type { MemorySet } from "../types";

// DATA_DIR must be set before db.ts loads, because it computes its file path at import time.
const root = path.join("/tmp/opencode", "memory-revision-db-test");
mkdirSync(root, { recursive: true });
const dataDir = mkdtempSync(path.join(root, "run-"));
process.env.DATA_DIR = dataDir;
const dbFile = path.join(dataDir, "memory-sets.json");

const SKILL_A = "skill-a";
const SKILL_B = "skill-b";
const NOW = "2026-12-27T10:00:00.000Z";

function setFor(id: string, owner: string, masterSubjectId: string | null, createdAt = NOW): MemorySet {
  return {
    id,
    owner,
    masterSubjectId,
    title: `Set ${id}`,
    topic: `Topic for ${id}`,
    technique: "",
    explanation: "",
    memory_hooks: [{ concept: "c", hook: "h" }],
    retention_plan: [],
    box: 1,
    dueAt: NOW,
    timesReviewed: 0,
    timesRemembered: 0,
    lastReviewedAt: null,
    createdAt,
    updatedAt: createdAt,
  } as unknown as MemorySet;
}

async function loadDb() {
  return import("./db");
}

test("empty state: no file means no sets, and nothing is written", async () => {
  rmSync(dbFile, { force: true });
  const db = await loadDb();
  assert.deepEqual(await db.listSets("alice", { activeId: SKILL_A, legacyId: SKILL_A }), []);
  assert.equal(await db.getSet("missing", "alice", { activeId: SKILL_A, legacyId: SKILL_A }), null);
});

test("happy path: a saved set is listed for its owner and skill", async () => {
  rmSync(dbFile, { force: true });
  const db = await loadDb();
  await db.insertSet(setFor("s1", "alice", SKILL_A));
  const scope = { activeId: SKILL_A, legacyId: SKILL_A };
  const listed = await db.listSets("alice", scope);
  assert.deepEqual(listed.map((s) => s.id), ["s1"]);
  assert.equal((await db.getSet("s1", "alice", scope))?.title, "Set s1");
});

test("skill rule: a set saved under one skill does not show under another", async () => {
  rmSync(dbFile, { force: true });
  const db = await loadDb();
  await db.insertSet(setFor("s1", "alice", SKILL_A));
  const other = { activeId: SKILL_B, legacyId: SKILL_A };
  assert.deepEqual(await db.listSets("alice", other), []);
  assert.equal(await db.getSet("s1", "alice", other), null);
  // It cannot be edited or deleted from the other skill either.
  assert.equal(await db.deleteSet("s1", "alice", other), false);
  assert.equal(await db.updateSetProgress("s1", "alice", other, [0]), null);
});

test("owner rule: another user never sees or changes the set", async () => {
  rmSync(dbFile, { force: true });
  const db = await loadDb();
  await db.insertSet(setFor("s1", "alice", SKILL_A));
  const scope = { activeId: SKILL_A, legacyId: SKILL_A };
  assert.deepEqual(await db.listSets("bob", scope), []);
  assert.equal(await db.deleteSet("s1", "bob", scope), false);
  assert.equal((await db.listSets("alice", scope)).length, 1);
});

test("legacy rule: an untagged set belongs to the oldest subject only", async () => {
  rmSync(dbFile, { force: true });
  const db = await loadDb();
  await db.insertSet(setFor("old", "alice", null));
  assert.equal((await db.listSets("alice", { activeId: SKILL_A, legacyId: SKILL_A })).length, 1);
  assert.equal((await db.listSets("alice", { activeId: SKILL_B, legacyId: SKILL_A })).length, 0);
});

test("error path: an unreadable file throws and is left as it was", async () => {
  const broken = "{ not json";
  writeFileSync(dbFile, broken, "utf8");
  const db = await loadDb();
  await assert.rejects(db.insertSet(setFor("s1", "alice", SKILL_A)), /could not be read/);
  assert.equal(readFileSync(dbFile, "utf8"), broken);
});

test("error path: a file with the wrong shape throws and is left as it was", async () => {
  const wrong = JSON.stringify({ other: 1 });
  writeFileSync(dbFile, wrong, "utf8");
  const db = await loadDb();
  await assert.rejects(db.listSets("alice", { activeId: SKILL_A, legacyId: SKILL_A }), /unexpected format/);
  assert.equal(readFileSync(dbFile, "utf8"), wrong);
});

test("cleanup: remove the temporary data folder", () => {
  rmSync(dataDir, { recursive: true, force: true });
});
