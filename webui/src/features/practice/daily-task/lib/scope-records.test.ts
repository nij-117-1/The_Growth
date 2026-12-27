import { test } from "node:test";
import assert from "node:assert/strict";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { findRecord, otherRecords } from "./scope-records";
import { normalizeState } from "./tasks";

const karate: MasterSubjectScope = { activeId: "karate", legacyId: "karate" };
const guitar: MasterSubjectScope = { activeId: "guitar", legacyId: "karate" };
const karateEntry = { masterSubjectId: "karate", history: [{ id: "k1" }] };
const guitarEntry = { masterSubjectId: "guitar", history: [{ id: "g1" }] };

test("happy path: the active subject's record is picked and the others are kept as stored", () => {
  const list = [karateEntry, guitarEntry];
  assert.equal(findRecord(list, guitar), guitarEntry);
  assert.deepEqual(otherRecords(list, guitar), [karateEntry]);
});

test("skill rule: a task saved under one subject does not show under another", () => {
  const list = [karateEntry];
  assert.equal(findRecord(list, guitar), undefined);
  assert.equal(normalizeState(findRecord(list, guitar)).history.length, 0);
});

test("untagged legacy records belong to the oldest subject only", () => {
  const legacy = { history: [{ id: "old" }] };
  assert.equal(findRecord([legacy], karate), legacy);
  assert.equal(findRecord([legacy], guitar), undefined);
});

test("empty state: no stored records or no active subject gives an empty task state", () => {
  assert.equal(findRecord([], karate), undefined);
  const empty = normalizeState(undefined);
  assert.deepEqual(empty.history, []);
  assert.equal(empty.offer, null);
  const noSubject = findRecord([karateEntry], { activeId: null, legacyId: "karate" });
  assert.equal(noSubject, undefined);
});

test("error path: entries that are not objects are ignored, never read as a match", () => {
  assert.equal(findRecord([null, "karate", 7], karate), undefined);
  assert.deepEqual(otherRecords([null, karateEntry], guitar), [null, karateEntry]);
});
