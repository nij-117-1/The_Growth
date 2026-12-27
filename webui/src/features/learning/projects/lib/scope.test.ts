// Checks the skill rule for saved projects: a project saved under one master subject does not
// show under another. Saved projects use inMasterSubjectScope from features/master-subject.
// The owner check and the file read are in db.ts, which imports "server-only", so they are not
// run here.
import test from "node:test";
import assert from "node:assert/strict";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";

const tagged = (masterSubjectId?: string) => ({ masterSubjectId });

test("skill rule: a project tagged with the active subject is shown", () => {
  const scope: MasterSubjectScope = { activeId: "python", legacyId: "python" };
  assert.equal(inMasterSubjectScope(tagged("python"), scope), true);
});

test("skill rule: a project saved under one subject is hidden under another", () => {
  const scope: MasterSubjectScope = { activeId: "maths", legacyId: "python" };
  assert.equal(inMasterSubjectScope(tagged("python"), scope), false);
});

test("skill rule: an untagged (older) project belongs to the oldest subject only", () => {
  assert.equal(inMasterSubjectScope(tagged(undefined), { activeId: "python", legacyId: "python" }), true);
  assert.equal(inMasterSubjectScope(tagged(undefined), { activeId: "maths", legacyId: "python" }), false);
});

test("empty state: with no active subject nothing is shown", () => {
  assert.equal(inMasterSubjectScope(tagged("python"), { activeId: null, legacyId: "python" }), false);
});

test("error path: an untagged project with no subjects at all is not shown", () => {
  assert.equal(inMasterSubjectScope(tagged(undefined), { activeId: null, legacyId: null }), false);
});
