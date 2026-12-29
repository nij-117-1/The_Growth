// src/features/learning/milestones/lib/store.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readMilestones, updateMilestones } from "./store";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import type { Milestone } from "../types";

const NAMESPACE = "milestones";
const CREATED = "2026-01-01T00:00:00.000Z";

function record(id: string, order: number, masterSubjectId?: string): Milestone {
  return {
    id,
    title: `Title ${id}`,
    skill: "Chess",
    criterion: `Can show this: ${id}`,
    verification: "self-check",
    status: "not_started",
    achievedAt: null,
    order,
    evidence: [],
    ...(masterSubjectId ? { masterSubjectId } : {}),
    createdAt: CREATED,
    updatedAt: CREATED,
  };
}

const ids = (list: readonly Milestone[]) => list.map((m) => m.id);

test("an empty user gets an empty ladder, with and without an active subject", async () => {
  const user = "store_empty_user";
  assert.deepEqual(await readMilestones(user, { activeId: "subj-a", legacyId: "subj-a" }), []);
  assert.deepEqual(await readMilestones(user, { activeId: null, legacyId: null }), []);
});

test("reads return only the active subject, in ladder order, with untagged records under the oldest subject", async () => {
  const user = "store_scope_user";
  await writeUserData(user, NAMESPACE, [
    record("a-second", 1, "subj-a"),
    record("b-only", 0, "subj-b"),
    record("legacy-first", 0), // untagged: belongs to the oldest subject (subj-a)
    record("a-first", 0, "subj-a"),
  ]);
  const scopeA = { activeId: "subj-a", legacyId: "subj-a" };
  // Order 0 ties break by id, so "a-first" comes before "legacy-first".
  const inA = ids(await readMilestones(user, scopeA));
  assert.deepEqual(inA, ["a-first", "legacy-first", "a-second"]);
  assert.deepEqual(ids(await readMilestones(user, { activeId: "subj-b", legacyId: "subj-a" })), ["b-only"]);
});

test("with no active subject, nothing is shown", async () => {
  const user = "store_no_active_user";
  await writeUserData(user, NAMESPACE, [record("a", 0, "subj-a")]);
  assert.deepEqual(await readMilestones(user, { activeId: null, legacyId: "subj-a" }), []);
});

test("one user's milestones are never visible to another user", async () => {
  await writeUserData("store_alice", NAMESPACE, [record("alice-goal", 0, "subj-a")]);
  const bob = await readMilestones("store_bob", { activeId: "subj-a", legacyId: "subj-a" });
  assert.deepEqual(bob, []);
  const alice = await readMilestones("store_alice", { activeId: "subj-a", legacyId: "subj-a" });
  assert.deepEqual(ids(alice), ["alice-goal"]);
});

test("a write keeps other subjects' records exactly as stored and tags new records with the active subject", async () => {
  const user = "store_write_user";
  const other = { ...record("b-keep", 0, "subj-b"), criterion: "Can show this: keep me" };
  await writeUserData(user, NAMESPACE, [other]);
  const scope = { activeId: "subj-a", legacyId: "subj-a" };
  const saved = await updateMilestones(user, scope, (current) => [...current, record("a-new", current.length)]);
  assert.deepEqual(ids(saved), ["a-new"]);
  assert.equal(saved[0].masterSubjectId, "subj-a");
  const stored = await readUserData<unknown[]>(user, NAMESPACE, []);
  assert.deepEqual(stored.find((r) => (r as { id: string }).id === "b-keep"), other);
  assert.equal(stored.length, 2);
});

test("a change cannot add a record whose id belongs to another subject", async () => {
  const user = "store_clash_user";
  await writeUserData(user, NAMESPACE, [record("b-taken", 0, "subj-b")]);
  const scope = { activeId: "subj-a", legacyId: "subj-a" };
  const saved = await updateMilestones(user, scope, (current) => [...current, record("b-taken", 0)]);
  assert.deepEqual(saved, []);
  const stored = await readUserData<{ id: string; masterSubjectId?: string }[]>(user, NAMESPACE, []);
  assert.equal(stored.length, 1);
  assert.equal(stored[0].masterSubjectId, "subj-b");
});

test("unreadable stored rows are kept, not dropped, on write", async () => {
  const user = "store_junk_user";
  await writeUserData(user, NAMESPACE, ["not a milestone", 42, record("a-one", 0, "subj-a")]);
  const scope = { activeId: "subj-a", legacyId: "subj-a" };
  await updateMilestones(user, scope, (current) => current);
  const stored = await readUserData<unknown[]>(user, NAMESPACE, []);
  assert.equal(stored[0], "not a milestone");
  assert.equal(stored[1], 42);
});

test("a write with no active subject is refused and creates no file", async () => {
  const user = "store_refuse_user";
  await assert.rejects(
    updateMilestones(user, { activeId: null, legacyId: null }, (current) => current),
    /Choose a master subject first/,
  );
  assert.deepEqual(await readUserData<unknown[]>(user, NAMESPACE, ["unset"]), ["unset"]);
});

test("a change that throws writes nothing", async () => {
  const user = "store_throw_user";
  const before = [record("a-keep", 0, "subj-a")];
  await writeUserData(user, NAMESPACE, before);
  const scope = { activeId: "subj-a", legacyId: "subj-a" };
  await assert.rejects(
    updateMilestones(user, scope, () => {
      throw new Error("limit reached");
    }),
    /limit reached/,
  );
  assert.deepEqual(await readUserData(user, NAMESPACE, []), before);
});

test("an unsafe username is rejected before any file is touched", async () => {
  await assert.rejects(readMilestones("../escape", { activeId: "subj-a", legacyId: "subj-a" }), /Invalid username/);
});
