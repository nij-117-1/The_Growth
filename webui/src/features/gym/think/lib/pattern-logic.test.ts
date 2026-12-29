/** Pattern and Logic drill: the question mix, the explanations, and per-user progress storage. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildQuestion, DRILLS } from "./drills";
import { deduction } from "./logic";
import { createRng } from "./rng";
import { describeSkill, levelsOf, MAX_LEVEL, normalizeProgress } from "./progress";
import { addResult, clearProgress, readProgress } from "./store";
import type { Question } from "./types";

const DRILL = "pattern-logic" as const;
const LEVELS = [1, 2, 3, 4, 5];
const lines = (q: Question) => (q.figure?.type === "text" ? q.figure.lines : []);

test("happy path: a set of six is sequences, grids and deduction, two of each, at every level", () => {
  assert.equal(DRILLS[DRILL].length, 6);
  for (const level of LEVELS) {
    const levels = { ...levelsOf(normalizeProgress(null)), logic: level };
    for (let seed = 1; seed <= 30; seed++) {
      const kinds: string[] = Array.from({ length: DRILLS[DRILL].length }, (_, i) => {
        const q = buildQuestion(DRILL, seed, i, levels);
        assert.equal(q.skill, "logic", `seed ${seed} question ${i}`);
        return q.kind;
      });
      const count = (kind: string) => kinds.filter((k) => k === kind).length;
      assert.deepEqual([count("sequence"), count("matrix"), count("deduction")], [2, 2, 2], `level ${level} seed ${seed}`);
    }
  }
});

test("explanations name the answer that is marked correct", () => {
  const levels = { ...levelsOf(normalizeProgress(null)), logic: 3 };
  for (let seed = 1; seed <= 60; seed++) {
    for (let i = 0; i < DRILLS[DRILL].length; i++) {
      const q = buildQuestion(DRILL, seed, i, levels);
      const label = `${q.kind} seed ${seed} question ${i}`;
      const right = q.options[q.answer];
      assert.ok(right, label);
      if (q.kind === "sequence") {
        assert.ok(q.explain.includes(`So the next number is ${right.text}.`), label);
      } else if (q.kind === "matrix") {
        const tile = right.figure?.type === "tile" ? right.figure.tile : null;
        assert.ok(tile, label);
        assert.ok(q.explain.includes(`The missing tile is ${tile.count} ${tile.fill} ${tile.shape}`), label);
      } else {
        // "In order, from A to B: x, y, z." lists every person once, and the answer is among them.
        const list = q.explain.split(": ")[1].replace(/\.$/, "").split(", ");
        assert.equal(list.length, lines(q).length + 1, label);
        assert.ok(list.includes(right.text!), label);
      }
    }
  }
});

test("deduction: people, clues and options follow the level", () => {
  // [level, people]: the puzzle has one clue fewer than people, and three people give three options.
  const cases: [number, number][] = [
    [1, 3],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
  ];
  for (const [level, people] of cases) {
    for (let seed = 1; seed <= 40; seed++) {
      const q = deduction(createRng(seed), level);
      const label = `level ${level} seed ${seed}`;
      assert.equal(lines(q).length, people - 1, label);
      assert.equal(q.options.length, Math.min(4, people), label);
    }
  }
});

test("empty state: a new user sees the Pattern and logic skill as not tried, at level 1", async () => {
  const progress = await readProgress("new-logic-user");
  assert.equal(progress.logic.level, 1);
  assert.equal(progress.logic.answered, 0);
  assert.equal(describeSkill(progress.logic), "Not tried yet");
});

test("progress is kept per user: one person's answers never change another's", async () => {
  await addResult("ana-logic", "logic", true);
  await addResult("ana-logic", "logic", true);
  const ana = await readProgress("ana-logic");
  const ben = await readProgress("ben-logic");
  assert.equal(ana.logic.level, 2);
  assert.equal(ana.logic.answered, 2);
  assert.equal(ben.logic.level, 1);
  assert.equal(ben.logic.answered, 0);
});

test("levels: two right in a row go up, a wrong answer goes down, and the level stays in 1 to 5", async () => {
  const top = "top-logic";
  for (let i = 0; i < 12; i++) await addResult(top, "logic", true);
  assert.equal((await readProgress(top)).logic.level, MAX_LEVEL);
  await addResult(top, "logic", false);
  assert.equal((await readProgress(top)).logic.level, MAX_LEVEL - 1);
  const bottom = "bottom-logic";
  for (let i = 0; i < 3; i++) await addResult(bottom, "logic", false);
  assert.equal((await readProgress(bottom)).logic.level, 1);
});

test("error path: an invalid username is refused for reads and writes", async () => {
  for (const bad of ["", ".", "..", "../ana", "ana/../../ben", "a b"]) {
    await assert.rejects(readProgress(bad), /Invalid username/, JSON.stringify(bad));
    await assert.rejects(addResult(bad, "logic", true), /Invalid username/, JSON.stringify(bad));
  }
});

test("clearing one user's progress leaves another user's progress in place", async () => {
  await addResult("cara-logic", "logic", true);
  await addResult("dev-logic", "logic", true);
  await clearProgress("cara-logic");
  assert.equal((await readProgress("cara-logic")).logic.answered, 0);
  assert.equal((await readProgress("dev-logic")).logic.answered, 1);
});
