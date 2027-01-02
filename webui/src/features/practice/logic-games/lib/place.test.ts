// Checks the Logic Games place rules: which skill or subskill a session sends, the level mapping,
// and the refusal of a skill name as a topic. Pure logic, no I/O.
import test from "node:test";
import assert from "node:assert/strict";
import type { PlaceOption } from "@/features/sessions/lib/session-place";
import {
  difficultyFor,
  GAME_DIFFICULTY_FOR_LEVEL,
  lockedTopic,
  logicWhere,
  namesASkill,
  THINK_DIFFICULTY_FOR_LEVEL,
} from "./place";

const options: PlaceOption[] = [
  {
    skillId: "py",
    name: "Python",
    subskills: [
      { id: "dec", name: "Decorators", archived: false, level: "hard" },
      { id: "old", name: "Old topic", archived: true },
    ],
  },
];

test("logicWhere: a General session (no place) sends no skill", () => {
  assert.equal(logicWhere(null), null);
  assert.equal(logicWhere(undefined), null);
});

test("logicWhere: a skill or subskill place is sent as its ids", () => {
  assert.deepEqual(logicWhere({ skillId: "py", subskillId: null }), { skillId: "py", subskillId: null });
  assert.deepEqual(logicWhere({ skillId: "py", subskillId: "dec" }), { skillId: "py", subskillId: "dec" });
});

test("lockedTopic: a subskill session uses the subskill name, never the skill name", () => {
  assert.equal(lockedTopic({ skillId: "py", subskillId: "dec" }, options), "Decorators");
  assert.equal(lockedTopic({ skillId: "py", subskillId: null }, options), "");
  assert.equal(lockedTopic(null, options), "");
});

test("difficultyFor: the subskill level sets the tier, for riddles and puzzles and for the guess game", () => {
  assert.equal(difficultyFor({ skillId: "py", subskillId: "dec" }, options, THINK_DIFFICULTY_FOR_LEVEL), "expert");
  assert.equal(difficultyFor({ skillId: "py", subskillId: "dec" }, options, GAME_DIFFICULTY_FOR_LEVEL), "hard");
});

test("difficultyFor: no subskill level means no override", () => {
  assert.equal(difficultyFor({ skillId: "py", subskillId: null }, options, THINK_DIFFICULTY_FOR_LEVEL), undefined);
  assert.equal(difficultyFor(null, options, GAME_DIFFICULTY_FOR_LEVEL), undefined);
});

test("THINK and GAME tables cover every subskill level", () => {
  assert.deepEqual(THINK_DIFFICULTY_FOR_LEVEL, { easy: "novice", normal: "intermediate", hard: "expert", expert: "genius" });
  assert.deepEqual(GAME_DIFFICULTY_FOR_LEVEL, { easy: "easy", normal: "medium", hard: "hard", expert: "expert" });
});

test("namesASkill: a typed topic that is exactly a skill name is refused; a subtopic is not", () => {
  assert.equal(namesASkill("python", options), true);
  assert.equal(namesASkill("  Python ", options), true);
  assert.equal(namesASkill("Decorators", options), false);
  assert.equal(namesASkill("", options), false);
});
