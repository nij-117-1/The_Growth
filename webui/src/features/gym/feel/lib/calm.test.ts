import { test } from "node:test";
import assert from "node:assert/strict";
import type { CheckIn } from "../types";
import { changeFrom, matchAction, normalizeInner, patterns, whatHelps } from "./calm";
import { suggestsDanger } from "./safety";

test("a feeling gets one matched action", () => {
  assert.equal(matchAction("angry", 5), "wait");
  assert.equal(matchAction("angry", 2), "unhook");
  assert.equal(matchAction("afraid", 3), "breathe");
  assert.equal(matchAction("ashamed", 1), "kind");
  assert.equal(changeFrom(4, 2), "better");
  assert.equal(changeFrom(2, 2), "same");
});

test("what helps ranks by how often it helped", () => {
  const base = { family: null, before: 4, after: 2 };
  const list = whatHelps([
    { ...base, action: "breathe", change: "better" },
    { ...base, action: "ground", change: "same", before: null, after: null },
  ]);
  assert.deepEqual(list[0], { action: "breathe", tried: 1, better: 1, before: 4, after: 2 });
  assert.equal(list[1].before, null);
});

test("patterns need ten check-ins", () => {
  const item = (day: number, intensity: number): CheckIn => ({ id: `${day}`, createdAt: `2026-03-${String(day).padStart(2, "0")}T10:00:00Z`, family: "afraid", feeling: "Anxious", intensity, trigger: "", need: "Rest" });
  const list = Array.from({ length: 10 }, (_, i) => item(i + 1, 3));
  assert.equal(patterns(list.slice(1), "2026-03-11T00:00:00Z"), null);
  const found = patterns(list, "2026-03-11T00:00:00Z")!;
  assert.equal(found.feelings[0].times, 10);
  assert.equal(found.day, "Sundays");
  assert.equal(found.recent, 3);
  assert.equal(found.earlier, null);
});

test("damaged records are dropped", () => {
  const data = normalizeInner({ notes: [{ id: "a", createdAt: "x", text: "hi" }, { id: "b" }], moments: "no" });
  assert.equal(data.notes.length, 1);
  assert.deepEqual(data.moments, []);
});

test("danger phrases in other languages are caught", () => {
  for (const text of ["quiero morir", "Je veux mourir", "main marna chahta hoon", "आत्महत्या के विचार"]) {
    assert.equal(suggestsDanger(text), true, text);
  }
});
