import assert from "node:assert/strict";
import { test } from "node:test";
import { CHALLENGE_NAMESPACE, challengeNamespaceFor } from "./namespace";

const SKILL_A = "3f2c9a10-1111-4b7e-9d00-aaaaaaaaaaaa";
const SKILL_B = "7d1e4b22-2222-4c8f-8e11-bbbbbbbbbbbb";

test("the key format is unchanged, so existing drafts still load", () => {
  assert.equal(CHALLENGE_NAMESPACE, "challenges");
  assert.equal(challengeNamespaceFor(SKILL_A), `challenges-${SKILL_A}`);
});

test("each skill gets its own draft namespace", () => {
  assert.notEqual(challengeNamespaceFor(SKILL_A), challengeNamespaceFor(SKILL_B));
});

test("the same skill always maps to the same namespace", () => {
  assert.equal(challengeNamespaceFor(SKILL_A), challengeNamespaceFor(SKILL_A));
});
