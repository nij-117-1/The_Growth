// src/features/practice/negotiation/lib/next-step.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { nextStep } from "./next-step";

test("a closed session shows no next step", () => {
  assert.equal(nextStep({ complete: true, sentMessages: 4, draft: "" }), "");
});

test("an empty first turn asks for an opening message", () => {
  assert.match(nextStep({ complete: false, sentMessages: 0, draft: "   " }), /opening/);
});

test("a draft before any message offers to send or ask the coach", () => {
  assert.match(nextStep({ complete: false, sentMessages: 0, draft: "Hello" }), /open the talk/);
});

test("a draft during the talk offers to send or ask the coach, and says the coach stays private", () => {
  const text = nextStep({ complete: false, sentMessages: 2, draft: "What would make this work?" });
  assert.match(text, /ask the coach first/);
  assert.match(text, /will not see/);
});

test("with no draft mid-talk, the next step is to keep going or end and evaluate", () => {
  assert.match(nextStep({ complete: false, sentMessages: 3, draft: "" }), /End & evaluate/);
});
