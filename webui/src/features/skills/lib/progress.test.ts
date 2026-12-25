import assert from "node:assert/strict";
import { test } from "node:test";
import type { Ladder } from "../types";
import { applyCheck, normalizeProgress, summarizeLadder } from "./progress";

const step = (id: string, extra = {}) => ({ id, title: id, canDo: id, how: [], doneWhen: id, ...extra });
const ladder: Ladder = { id: "x", group: "mind", title: "X", blurb: "", area: "mind", steps: [step("a", { reviewDays: 30 }), step("b", { inPerson: true }), step("c")] };

test("the start check skips in-person steps and keeps real records", () => {
  const first = applyCheck(ladder, undefined, ["a", "b"], "2026-01-01");
  assert.deepEqual(Object.keys(first.steps), ["a"]);
  const real = { checked: true, steps: { c: { day: "2026-01-02", how: "real" as const } } };
  assert.equal(applyCheck(ladder, real, [], "2026-02-01").steps.c.how, "real");
});

test("summary gives the next step and what is due", () => {
  const summary = summarizeLadder(ladder, { checked: true, steps: { a: { day: "2026-01-01", how: "real" } } }, "2026-01-31");
  assert.equal(summary.next?.id, "b");
  assert.deepEqual(summary.due.map((s) => s.id), ["a"]);
});

test("damaged data is dropped", () => {
  assert.deepEqual(normalizeProgress({ x: { steps: { a: { day: 1 } } }, y: null }), { x: { checked: false, steps: {} }, y: { checked: false, steps: {} } });
});
