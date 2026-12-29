import assert from "node:assert/strict";
import { test } from "node:test";
import { fromLegacy, legacyTakesKey, takesKey, type LegacyRehearsal } from "./take";

const blob = new Blob(["fake audio"], { type: "audio/webm" });
const legacy = (over: Partial<LegacyRehearsal> = {}): LegacyRehearsal => ({
  id: "take-1",
  owner: "amy",
  at: "2026-12-01T10:00:00.000Z",
  blob,
  seconds: 42,
  target: 60,
  goal: "Say what the team did this week",
  pauses: [2.4],
  transcript: "We shipped the billing fix on Monday.",
  ...over,
});

test("an old Speech Rehearsal take keeps its audio, time and transcript", () => {
  const take = fromLegacy(legacy());
  assert.equal(take.id, "take-1");
  assert.equal(take.owner, "amy");
  assert.equal(take.at, "2026-12-01T10:00:00.000Z");
  assert.equal(take.blob, blob);
  assert.equal(take.seconds, 42);
  assert.equal(take.targetSeconds, 60);
  assert.equal(take.transcript, "We shipped the billing fix on Monday.");
  assert.deepEqual(take.pauses, [2.4]);
  assert.equal(take.prepSeconds, 0);
  assert.equal(take.source, "own");
  assert.equal(take.legacy, true);
});

test("the topic is the goal, and an opening drill says so", () => {
  assert.equal(fromLegacy(legacy()).topic, "Say what the team did this week");
  assert.equal(fromLegacy(legacy({ drill: true })).topic, "Opening drill: Say what the team did this week");
  assert.equal(fromLegacy(legacy({ drill: false })).topic, "Say what the team did this week");
});

test("a take without a transcript or measured pauses stays empty, not invented", () => {
  const take = fromLegacy(legacy({ transcript: undefined, pauses: null }));
  assert.equal(take.transcript, undefined);
  assert.equal(take.pauses, null);
  assert.equal(take.self, undefined);
  assert.equal(take.ai, undefined);
});

test("each owner gets their own storage keys, and the old and new keys differ", () => {
  assert.equal(takesKey("amy"), "extempore:amy");
  assert.equal(legacyTakesKey("amy"), "speech:amy");
  assert.notEqual(takesKey("amy"), takesKey("ben"));
  assert.notEqual(takesKey("amy"), legacyTakesKey("amy"));
});
