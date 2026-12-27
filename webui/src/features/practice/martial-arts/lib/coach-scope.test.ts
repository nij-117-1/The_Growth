import assert from "node:assert/strict";
import { test } from "node:test";
import { inMasterSubjectScope, type MasterSubjectScope } from "../../../master-subject/lib/scope";

// The coach store (store.ts) keeps one record per subject and uses this rule to pick the record.
const A = "subject-a";
const B = "subject-b";
const inA: MasterSubjectScope = { activeId: A, legacyId: A };
const inB: MasterSubjectScope = { activeId: B, legacyId: A };

test("happy path: a record tagged with the active subject is in scope", () => {
  assert.equal(inMasterSubjectScope({ masterSubjectId: A }, inA), true);
});

test("skill rule: a record saved under one subject does not show under another", () => {
  assert.equal(inMasterSubjectScope({ masterSubjectId: A }, inB), false);
  assert.equal(inMasterSubjectScope({ masterSubjectId: B }, inA), false);
});

test("legacy: an untagged record belongs to the oldest subject only", () => {
  assert.equal(inMasterSubjectScope({ masterSubjectId: null }, inA), true);
  assert.equal(inMasterSubjectScope({ masterSubjectId: null }, inB), false);
});

test("empty state: with no active subject, nothing is in scope", () => {
  assert.equal(inMasterSubjectScope({ masterSubjectId: A }, { activeId: null, legacyId: A }), false);
});

test("error path: an untagged record with no subject at all is in no scope", () => {
  assert.equal(inMasterSubjectScope({}, { activeId: A, legacyId: null }), false);
});
