import assert from "node:assert/strict";
import { test } from "node:test";

import { BOXING } from "./curriculum";
import { buildBasicPlan, planMinutes } from "./plan";
import { buildTechniqueViews } from "./progress";

const { stages, techniques } = BOXING;

test("technique ids are unique", () => {
  assert.equal(new Set(techniques.map((t) => t.id)).size, techniques.length);
});

test("requires refer only to earlier techniques", () => {
  const seen = new Set<string>();
  for (const t of techniques) {
    for (const id of t.requires) assert.ok(seen.has(id), `${t.id} requires ${id}`);
    seen.add(t.id);
  }
  assert.deepEqual(techniques[0].requires, []);
});

test("stages exist, are used and come in teaching order", () => {
  const numbers = stages.map((s) => s.number);
  assert.deepEqual(numbers, [1, 2, 3, 4]);
  for (const t of techniques) assert.ok(numbers.includes(t.stage), t.id);
  for (const n of numbers) assert.ok(techniques.some((t) => t.stage === n), `stage ${n}`);
  techniques.reduce((previous, t) => {
    assert.ok(t.stage >= previous, t.id);
    return t.stage;
  }, 1);
});

test("no field is empty", () => {
  for (const s of stages) assert.ok(s.title.trim() && s.goal.trim(), `stage ${s.number}`);
  for (const t of techniques) {
    for (const value of [t.id, t.name, t.kind, t.drill, t.passTest]) assert.ok(value.trim(), t.id);
    for (const list of [t.cues, t.mistakes]) {
      assert.ok(list.length > 0 && list.every((item) => item.trim()), t.id);
    }
  }
});

test("day one opens a few basics, no punches, and fills most of the time", () => {
  const views = buildTechniqueViews(BOXING, {});
  const open = views.filter((t) => t.status !== "locked").map((t) => t.id);
  assert.deepEqual(open, ["stance", "guard", "step-forward-back"]);
  for (const minutes of [10, 20, 30, 45] as const) {
    const plan = buildBasicPlan({ views, pain: "none", painWhere: "", minutes })!;
    assert.ok(plan.blocks.length >= 2);
    assert.ok(planMinutes({ minutes, blocks: plan.blocks }) >= minutes * 0.8, `${minutes}`);
  }
});
