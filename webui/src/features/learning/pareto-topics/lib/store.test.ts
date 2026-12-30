// src/features/learning/pareto-topics/lib/store.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, promises as fs } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { ParetoList } from "../types";
import { PARETO_DEFAULTS, PARETO_LIST_NAMESPACE } from "../options";
import { changeParetoListsFor, loadParetoListsFor } from "./store";

// Each run uses its own temp USER_DATA_DIR, so no real data is read or changed.
const dataRoot = mkdtempSync(path.join(tmpdir(), "pareto-user-data-"));
process.env.USER_DATA_DIR = dataRoot;

const SUBJECT_A = "subject-a";
const SUBJECT_B = "subject-b";

const scopeA: MasterSubjectScope = { activeId: SUBJECT_A, legacyId: SUBJECT_A };
const scopeB: MasterSubjectScope = { activeId: SUBJECT_B, legacyId: SUBJECT_A };

function list(id: string, updatedAt: string, masterSubjectId?: string): ParetoList {
  return {
    id,
    form: { ...PARETO_DEFAULTS, field: `Field ${id}` },
    result: { topics: [], skipForNow: [], coachNote: "" },
    createdAt: updatedAt,
    updatedAt,
    ...(masterSubjectId ? { masterSubjectId } : {}),
  };
}

/** A username that no other test uses, so each test gets its own data file. */
let counter = 0;
function freshUser(): string {
  counter += 1;
  return `learner-${process.pid}-${counter}`;
}

test("empty state: a new learner with no saved file gets an empty list", async () => {
  const user = freshUser();
  assert.deepEqual(await loadParetoListsFor(user, scopeA), []);
});

test("happy path: a saved list is returned under its own subject", async () => {
  const user = freshUser();
  const saved = await changeParetoListsFor(user, scopeA, (current) => [list("one", "2026-01-02T00:00:00.000Z"), ...current]);
  assert.deepEqual(saved.map((item) => item.id), ["one"]);
  assert.equal(saved[0].masterSubjectId, SUBJECT_A);

  const reloaded = await loadParetoListsFor(user, scopeA);
  assert.deepEqual(reloaded.map((item) => item.id), ["one"]);
});

test("lists are sorted newest first by updatedAt", async () => {
  const user = freshUser();
  await changeParetoListsFor(user, scopeA, () => [
    list("old", "2026-01-01T00:00:00.000Z"),
    list("new", "2026-03-01T00:00:00.000Z"),
    list("mid", "2026-02-01T00:00:00.000Z"),
  ]);
  const lists = await loadParetoListsFor(user, scopeA);
  assert.deepEqual(lists.map((item) => item.id), ["new", "mid", "old"]);
});

test("subject scope: lists of another subject are hidden but kept in the file", async () => {
  const user = freshUser();
  await changeParetoListsFor(user, scopeA, () => [list("in-a", "2026-01-01T00:00:00.000Z")]);
  await changeParetoListsFor(user, scopeB, (current) => [list("in-b", "2026-01-02T00:00:00.000Z"), ...current]);

  assert.deepEqual((await loadParetoListsFor(user, scopeA)).map((item) => item.id), ["in-a"]);
  assert.deepEqual((await loadParetoListsFor(user, scopeB)).map((item) => item.id), ["in-b"]);
});

test("a write under one subject does not overwrite lists saved under another", async () => {
  const user = freshUser();
  await changeParetoListsFor(user, scopeA, () => [list("in-a", "2026-01-01T00:00:00.000Z")]);
  await changeParetoListsFor(user, scopeB, () => []);
  // Deleting everything in subject B must not remove subject A's list.
  assert.deepEqual((await loadParetoListsFor(user, scopeA)).map((item) => item.id), ["in-a"]);
});

test("legacy untagged lists belong to the oldest subject only", async () => {
  const user = freshUser();
  await changeParetoListsFor(user, scopeA, (current) => current);
  const file = path.join(dataRoot, user, `${PARETO_LIST_NAMESPACE}.json`);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify([list("legacy", "2026-01-01T00:00:00.000Z")]));

  assert.deepEqual((await loadParetoListsFor(user, scopeA)).map((item) => item.id), ["legacy"]);
  assert.deepEqual(await loadParetoListsFor(user, scopeB), []);
});

test("no active subject: a write is refused and nothing is saved", async () => {
  const user = freshUser();
  const none: MasterSubjectScope = { activeId: null, legacyId: null };
  await assert.rejects(
    changeParetoListsFor(user, none, (current) => [list("x", "2026-01-01T00:00:00.000Z"), ...current]),
    /Choose a master subject first/,
  );
  assert.deepEqual(await loadParetoListsFor(user, scopeA), []);
});

test("owner scoping: one learner's lists are never visible to another learner", async () => {
  const alice = freshUser();
  const bob = freshUser();
  await changeParetoListsFor(alice, scopeA, () => [list("alice-list", "2026-01-01T00:00:00.000Z")]);
  assert.deepEqual(await loadParetoListsFor(bob, scopeA), []);
});

test("invalid username is refused before any file is touched", async () => {
  await assert.rejects(loadParetoListsFor("../escape", scopeA), /Invalid username/);
});

test("a damaged saved file throws instead of being overwritten", async () => {
  const user = freshUser();
  const file = path.join(dataRoot, user, `${PARETO_LIST_NAMESPACE}.json`);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, "{ not json");

  await assert.rejects(changeParetoListsFor(user, scopeA, (current) => current));
  assert.equal(await fs.readFile(file, "utf8"), "{ not json");
});

test("a change that throws writes nothing", async () => {
  const user = freshUser();
  await changeParetoListsFor(user, scopeA, () => [list("keep", "2026-01-01T00:00:00.000Z")]);
  await assert.rejects(
    changeParetoListsFor(user, scopeA, () => {
      throw new Error("boom");
    }),
    /boom/,
  );
  assert.deepEqual((await loadParetoListsFor(user, scopeA)).map((item) => item.id), ["keep"]);
});
