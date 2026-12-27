import assert from "node:assert/strict";
import test from "node:test";
import { coachId, coachSubjectId } from "./coach-id";

test("a coach id leads back to its skill", () => {
  assert.equal(coachSubjectId(coachId("abc-123")), "abc-123");
});

test("other agent ids are not coaches", () => {
  for (const id of ["builtin-skill-coach", "builtin-coach-", "my-1", "abc"]) assert.equal(coachSubjectId(id), null);
});

test("a coach id fits the memory folder limit", () => {
  assert.match(coachId(crypto.randomUUID()), /^[A-Za-z0-9_-]{1,64}$/);
});
