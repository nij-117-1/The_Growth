import test from "node:test";
import assert from "node:assert/strict";
import { LIMITS, PACK_IDS, StageSchema } from "../../types";
import { GOAL_EXAMPLES } from "./examples";
import { buildStages, mergeEdit, moveItem, openCheckpoint, percentDone, pickStageId, progress, searchQueries } from "./stages";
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

test("the next step is the first open checkpoint of the stage", () => {
  const stage = {
    id: "s1",
    title: "Learn",
    summary: "",
    checkpoints: [
      { id: "a", text: "Read", done: true },
      { id: "b", text: "Practise", done: false },
      { id: "c", text: "Test", done: false },
    ],
  };
  assert.equal(openCheckpoint(stage)?.id, "b");
  assert.equal(openCheckpoint({ ...stage, checkpoints: stage.checkpoints.map((item) => ({ ...item, done: true })) }), null);
  assert.equal(openCheckpoint({ ...stage, checkpoints: [] }), null);
  assert.equal(openCheckpoint(undefined), null);
});

test("percent done is whole, bounded and safe with no checkpoints", () => {
  assert.equal(percentDone(0, 0), 0);
  assert.equal(percentDone(1, 3), 33);
  assert.equal(percentDone(3, 3), 100);
  assert.equal(percentDone(5, 3), 100);
});

test("every field kind has real goal examples with a field", () => {
  for (const pack of PACK_IDS) {
    assert.ok(GOAL_EXAMPLES[pack].length >= 2);
    for (const example of GOAL_EXAMPLES[pack]) {
      assert.ok(example.goal.trim() && example.field.trim());
      assert.ok(example.goal.length <= LIMITS.goal && example.field.length <= LIMITS.field);
    }
  }
});
