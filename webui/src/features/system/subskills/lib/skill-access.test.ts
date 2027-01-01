// Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/system/subskills/lib/skill-access.test.ts')"
import test from "node:test";
import assert from "node:assert/strict";
import { findOwnedSkill, isBeginner } from "./skill-access";

const mine = [
  { id: "py", name: "Python", profile: { level: "beginner" } },
  { id: "guitar", name: "Guitar", profile: {} },
];

test("a skill in the user's own list is found", () => {
  assert.equal(findOwnedSkill(mine, "py")?.name, "Python");
});

test("another person's skill id, or any unknown id, is not found", () => {
  assert.equal(findOwnedSkill(mine, "someone-elses-id"), null);
  assert.equal(findOwnedSkill(mine, ""), null);
  assert.equal(findOwnedSkill(mine, "x".repeat(101)), null);
});

test("a beginner starts on Easy, others are not beginners", () => {
  assert.equal(isBeginner(mine[0]), true);
  assert.equal(isBeginner(mine[1]), false);
});
