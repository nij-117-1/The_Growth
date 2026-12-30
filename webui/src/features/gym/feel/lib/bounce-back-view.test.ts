/** Tests for the bounce-back view rules: splitting, the next step, progress, and what a save still needs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { missingForSave, nextStepOf, progressOf, splitByTried } from "./bounce-back-view";

const tried = (id: string) => ({ id, triedAt: "2026-01-09T10:00:00.000Z" });
const waiting = (id: string) => ({ id, triedAt: null });

test("entries split into open and tried, keeping their stored order", () => {
  const list = [waiting("a"), tried("b"), waiting("c"), tried("d")];
  const { open, done } = splitByTried(list);
  assert.deepEqual(open.map((i) => i.id), ["a", "c"]);
  assert.deepEqual(done.map((i) => i.id), ["b", "d"]);
});

test("the next step is the first open entry, the newest one", () => {
  assert.equal(nextStepOf([waiting("newest"), waiting("older")])?.id, "newest");
});

test("with nothing open there is no next step", () => {
  assert.equal(nextStepOf([]), undefined);
});

test("progress counts tried entries out of all entries", () => {
  assert.deepEqual(progressOf([waiting("a"), tried("b"), tried("c")]), { tried: 2, total: 3 });
});

test("progress with no entries is zero of zero", () => {
  assert.deepEqual(progressOf([]), { tried: 0, total: 0 });
});

test("a blank form names both required answers", () => {
  assert.deepEqual(missingForSave({ happened: "", next: "  " }), ["what happened", "one small thing to try next"]);
});

test("a form with only the optional answers left out needs nothing more", () => {
  assert.deepEqual(missingForSave({ happened: "Missed the bus", next: "Set an alarm" }), []);
});

test("only the blank required answer is named", () => {
  assert.deepEqual(missingForSave({ happened: "Missed the bus", next: " " }), ["one small thing to try next"]);
});
