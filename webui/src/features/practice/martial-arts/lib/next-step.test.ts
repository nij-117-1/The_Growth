import assert from "node:assert/strict";
import { test } from "node:test";
import type { TechniqueView, TechniqueStatus } from "../types";
import { nextStep, percentPassed, stageProgress } from "./next-step";

function tech(id: string, stage: number, status: TechniqueStatus): TechniqueView {
  return {
    id,
    name: id,
    kind: "punch",
    stage,
    cues: [],
    mistakes: [],
    drill: "",
    passTest: `pass ${id}`,
    requires: [],
    status,
    progress: { timesDrilled: 0 },
  };
}

test("happy path: the first ready technique in teaching order is the next step", () => {
  const list = [tech("a", 1, "passed"), tech("b", 1, "ready"), tech("c", 2, "ready")];
  const step = nextStep(list);
  assert.equal(step.technique?.id, "b");
  assert.equal(step.passed, 1);
  assert.equal(step.total, 3);
  assert.equal(step.complete, false);
});

test("a drilling technique counts as the next step before a later ready one", () => {
  const list = [tech("a", 1, "passed"), tech("b", 1, "drilling"), tech("c", 1, "ready")];
  assert.equal(nextStep(list).technique?.id, "b");
});

test("locked techniques are skipped until their requirements pass", () => {
  const list = [tech("a", 1, "ready"), tech("b", 1, "locked")];
  assert.equal(nextStep(list).technique?.id, "a");
  const onlyLocked = [tech("a", 1, "passed"), tech("b", 1, "locked")];
  assert.equal(nextStep(onlyLocked).technique, null);
  assert.equal(nextStep(onlyLocked).complete, false);
});

test("edge: everything passed means complete with no next step", () => {
  const list = [tech("a", 1, "passed"), tech("b", 2, "passed")];
  const step = nextStep(list);
  assert.equal(step.complete, true);
  assert.equal(step.technique, null);
});

test("empty state: no techniques is not complete and has no next step", () => {
  const step = nextStep([]);
  assert.equal(step.complete, false);
  assert.equal(step.technique, null);
  assert.equal(step.total, 0);
});

test("stage progress counts only techniques in that stage", () => {
  const list = [tech("a", 1, "passed"), tech("b", 1, "ready"), tech("c", 2, "passed")];
  assert.deepEqual(stageProgress(list, 1), { passed: 1, total: 2 });
  assert.deepEqual(stageProgress(list, 2), { passed: 1, total: 1 });
  assert.deepEqual(stageProgress(list, 9), { passed: 0, total: 0 });
});

test("percent passed is rounded and stays between 0 and 100", () => {
  assert.equal(percentPassed(1, 3), 33);
  assert.equal(percentPassed(3, 3), 100);
  assert.equal(percentPassed(0, 0), 0);
  assert.equal(percentPassed(5, 3), 100);
  assert.equal(percentPassed(-1, 3), 0);
});
