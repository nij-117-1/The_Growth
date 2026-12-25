import { test } from "node:test";
import assert from "node:assert/strict";
import { talkSchema } from "../types";
import { breathAt } from "./breath";
import { normalizeCheckIns } from "./checkins";
import { suggestsDanger } from "./safety";

test("danger words are caught, everyday phrases are not", () => {
  for (const text of ["I want to die", "I've been hurting myself", "I don’t want to be alive", "I'm going to hurt him", "he hits me"]) {
    assert.equal(suggestsDanger(text), true, text);
  }
  for (const text of ["This deadline is killing me", "I could die of embarrassment", "My feet hurt", "I want to kill this bug"]) {
    assert.equal(suggestsDanger(text), false, text);
  }
});

test("breathing goes in for 4 then out for 6", () => {
  assert.deepEqual(breathAt(0), { phase: "in", left: 4 });
  assert.deepEqual(breathAt(4), { phase: "out", left: 6 });
  assert.deepEqual(breathAt(10), { phase: "in", left: 4 });
});

test("check-ins drop bad records and sort newest first", () => {
  const base = { family: "sad", feeling: "Lonely", intensity: 3, trigger: "", need: "" };
  const list = normalizeCheckIns([
    null,
    { ...base, id: "x", createdAt: "2026-03-01", feeling: "Proud" },
    { ...base, id: "a", createdAt: "2026-01-01" },
    { ...base, id: "b", createdAt: "2026-02-01" },
  ]);
  assert.deepEqual(list.map((c) => c.id), ["b", "a"]);
});

test("a talk must alternate, start with you and stay within limits", () => {
  const you = { from: "you", text: "Hi" };
  const them = { from: "them", text: "Hello" };
  const ok = (messages: unknown[]) => talkSchema.safeParse({ who: "friend", situation: "Plans", messages }).success;
  assert.equal(ok([you, them, you]), true);
  assert.equal(ok([them]), false);
  assert.equal(ok([you, you]), false);
  assert.equal(ok([{ from: "you", text: "a".repeat(801) }]), false);
  assert.equal(ok(Array.from({ length: 17 }, (_, i) => (i % 2 ? them : you))), false);
});
