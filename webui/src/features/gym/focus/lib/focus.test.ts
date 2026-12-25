import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeFocus, parseRunning, spentMinutes } from "./focus";

test("focus sessions", () => {
  assert.equal(parseRunning("x"), null);
  const run = parseRunning(JSON.stringify({ id: "a", task: "read", planned: 25, startedAt: 0, distractions: 2 }));
  assert.ok(run);
  assert.equal(spentMinutes(run, 10 * 60_000), 10);
  assert.equal(spentMinutes(run, 90 * 60_000), 25);
  assert.deepEqual(normalizeFocus([null, { id: "a" }]), []);
});
