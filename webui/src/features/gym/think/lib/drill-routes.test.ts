/** Checks the logic behind the Think hub and the drill route: drill ids, the skill rule, and the empty and error states. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildQuestion, DRILLS, isDrillId } from "./drills";
import { describeSkill, levelsOf, normalizeProgress, record } from "./progress";
import { SKILLS, type Skill } from "./types";

test("happy path: every drill id on the hub is accepted, and the drill route can find it", () => {
  for (const id of Object.keys(DRILLS)) assert.ok(isDrillId(id), id);
  assert.deepEqual(Object.keys(DRILLS), ["daily", "pattern-logic", "spatial", "numbers", "focus-memory"]);
});

test("error path: unknown ids, including object keys, are rejected so the route shows not found", () => {
  for (const id of ["", "Daily", "unknown", "constructor", "__proto__", "toString", "hasOwnProperty"]) {
    assert.equal(isDrillId(id), false, id);
  }
});

test("skill rule: each drill only asks questions from its own skills", () => {
  const levels = levelsOf(normalizeProgress(undefined));
  for (const id of Object.keys(DRILLS) as (keyof typeof DRILLS)[]) {
    const allowed = new Set<Skill>(DRILLS[id].skills);
    for (let index = 0; index < DRILLS[id].length * 2; index++) {
      const question = buildQuestion(id, 77, index, levels);
      assert.ok(allowed.has(question.skill), `${id} question ${index} asked ${question.skill}`);
    }
  }
  const mixed = new Set(Array.from({ length: DRILLS.daily.length }, (_, i) => buildQuestion("daily", 5, i, levels).skill));
  assert.deepEqual(mixed, new Set(SKILLS));
});

test("skill rule: a result under one skill leaves the other skills unchanged", () => {
  const before = normalizeProgress(undefined);
  const after = record(before, "spatial", true);
  for (const skill of SKILLS) {
    if (skill === "spatial") continue;
    assert.deepEqual(after[skill], before[skill], skill);
  }
  assert.equal(after.spatial.answered, 1);
});

test("empty state: a new user sees 'Not tried yet' for every skill", () => {
  const progress = normalizeProgress(undefined);
  for (const skill of SKILLS) assert.equal(describeSkill(progress[skill]), "Not tried yet", skill);
});

test("error path: damaged or wrong-shaped stored progress loads as a fresh start, without throwing", () => {
  for (const stored of [null, "text", 42, [1, 2], { logic: "bad" }, { number: { level: "x", recent: "no" } }]) {
    const progress = normalizeProgress(stored);
    for (const skill of SKILLS) {
      assert.equal(progress[skill].answered, 0, `${String(stored)} ${skill}`);
      assert.equal(progress[skill].level, 1, `${String(stored)} ${skill}`);
    }
  }
});
