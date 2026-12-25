import test from "node:test";
import assert from "node:assert/strict";
import { LIMITS, PACK_IDS, StageSchema } from "../../types";
import { buildStages, mergeEdit, moveItem, pickStageId, progress, searchQueries } from "./stages";
import { templateStages } from "./templates";

let n = 0;
const id = () => `id${++n}`;

test("every pack template gives valid, unticked stages", () => {
  for (const pack of PACK_IDS) {
    const stages = buildStages(templateStages(pack, "Cooking"), id);
    assert.ok(stages.length >= 4);
    for (const stage of stages) StageSchema.parse(stage);
    assert.equal(progress(stages).done, 0);
  }
});

test("drafts are clamped and ticks survive only on the same wording", () => {
  const old = buildStages([{ title: "A", summary: "", checkpoints: ["Pass exam", "Other"] }], id);
  old[0].checkpoints[0].done = true;
  const many = Array.from({ length: 30 }, (_, i) => ({ title: `S${i}`, summary: "x".repeat(2000), checkpoints: ["pass EXAM ", ""] }));
  const next = buildStages(many, id, old);
  assert.equal(next.length, LIMITS.stages);
  assert.equal(next[0].summary.length, LIMITS.text);
  assert.deepEqual(next[0].checkpoints.map((item) => item.done), [true]);
});

test("editing keeps stored ticks and repairs the current stage", () => {
  const stored = buildStages([{ title: "A", summary: "", checkpoints: ["a"] }, { title: "B", summary: "", checkpoints: ["b"] }], id);
  stored[0].checkpoints[0].done = true;
  const edited = stored.map((stage) => ({ ...stage, checkpoints: stage.checkpoints.map((item) => ({ ...item, done: false })) }));
  const merged = mergeEdit(stored, edited);
  assert.equal(merged[0].checkpoints[0].done, true);
  assert.equal(pickStageId(merged, "gone"), merged[1].id);
  assert.equal(pickStageId(merged, merged[0].id), merged[0].id);
  assert.equal(pickStageId([], "x"), "");
});

test("moving stays in range and queries are tidy", () => {
  assert.deepEqual(moveItem([1, 2, 3], 0, 1), [2, 1, 3]);
  assert.deepEqual(moveItem([1, 2, 3], 0, -1), [1, 2, 3]);
  assert.ok(searchQueries("Be a chef", "Cooking", "").every((query) => !query.includes("  ")));
});
