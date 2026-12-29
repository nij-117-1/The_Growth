// src/features/learning/one-percent/lib/subject-scope.test.ts
/**
 * Which paths show under the active master subject. Untagged (legacy) paths belong to the
 * oldest subject, so nothing disappears after master subjects were added.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { inMasterSubjectScope } from "@/features/master-subject/lib/scope";

const OLDEST = "subject-oldest";
const NEWER = "subject-newer";

test("a path shows only under the subject it was created in", () => {
  const scope = { activeId: NEWER, legacyId: OLDEST };
  assert.equal(inMasterSubjectScope({ masterSubjectId: NEWER }, scope), true);
  assert.equal(inMasterSubjectScope({ masterSubjectId: OLDEST }, scope), false);
});

test("legacy untagged paths show under the oldest subject, not the newer one", () => {
  const legacy = { masterSubjectId: null };
  assert.equal(inMasterSubjectScope(legacy, { activeId: OLDEST, legacyId: OLDEST }), true);
  assert.equal(inMasterSubjectScope(legacy, { activeId: NEWER, legacyId: OLDEST }), false);
});

test("empty state: no active subject means no path is listed", () => {
  assert.equal(inMasterSubjectScope({ masterSubjectId: OLDEST }, { activeId: null, legacyId: OLDEST }), false);
  assert.equal(inMasterSubjectScope({ masterSubjectId: null }, { activeId: null, legacyId: null }), false);
});

test("a learner with no subjects sees untagged paths nowhere", () => {
  assert.equal(inMasterSubjectScope({ masterSubjectId: null }, { activeId: NEWER, legacyId: null }), false);
});
