import test from "node:test";
import assert from "node:assert/strict";
import type { MasteryDoc } from "../types";
import { forClient, trapTurns } from "./room";

test("the browser never sees which claim is false", () => {
  const doc = {
    activeId: "f",
    fields: [{ id: "f", room: { id: "r", topicId: "t", trap: 1, turns: [{ who: "bluffer", text: "Trust me.", answer: "", claim: { claim: "c", isTrue: false, truth: "secret" } }] } }],
  } as unknown as MasteryDoc;
  const sent = JSON.stringify(forClient(doc));
  assert.ok(sent.includes("Trust me."));
  for (const hidden of ["secret", "isTrue", "trap"]) assert.ok(!sent.includes(hidden));
  assert.ok(JSON.stringify(doc).includes("secret"));
});

test("the trap is on one of the confident one's turns", () => {
  assert.deepEqual(trapTurns, [1, 4]);
});
