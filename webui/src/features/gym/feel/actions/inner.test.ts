/**
 * Tests for recordDrillAction, the server action behind "Stressed now" (and the wait drill).
 * It must log a finished drill under the signed-in user only, and must reject unknown drill names.
 * The identity lookup is replaced with a stub, as in learning-tasks/actions.test.ts. Fake users only.
 * Run from webui/ with: node /tmp/opencode/run-test.cjs src/features/gym/feel/actions/inner.test.ts
 */
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { readActivity } from "@/features/activity-log/lib/store";

let signedInAs = "drill-alice";

let inner: typeof import("./inner");
before(async () => {
  const guard = (await import("@/features/identity/lib/auth-guard")) as unknown as { validateIdentity: unknown };
  guard.validateIdentity = async () => ({ username: signedInAs, email: "", groups: [], mustChangePassword: false });
  inner = await import("./inner");
});

test("a finished stress sort is logged once for the signed-in user with its label", async () => {
  signedInAs = "drill-alice";
  await inner.recordDrillAction("stress");
  const log = await readActivity("drill-alice");
  const drills = log.filter((entry) => entry.key.startsWith("drill:stress:"));
  assert.equal(drills.length, 1);
  assert.equal(drills[0].label, "Stress sort");
  assert.equal(drills[0].source, "gym");
  assert.equal(drills[0].area, "discipline");
  assert.equal(drills[0].proof, "self");
});

test("each drill gets its own entry, so repeated sorts all count", async () => {
  signedInAs = "drill-repeat";
  await inner.recordDrillAction("stress");
  await inner.recordDrillAction("stress");
  const log = await readActivity("drill-repeat");
  assert.equal(log.filter((entry) => entry.key.startsWith("drill:stress:")).length, 2);
});

test("the wait drill is logged with its own label, not the stress label", async () => {
  signedInAs = "drill-wait";
  await inner.recordDrillAction("wait");
  const log = await readActivity("drill-wait");
  const waits = log.filter((entry) => entry.key.startsWith("drill:wait:"));
  assert.equal(waits.length, 1);
  assert.equal(waits[0].label, "Waited before acting");
});

test("owner scoping: a drill by one user never appears in another user's log", async () => {
  signedInAs = "drill-owner-a";
  await inner.recordDrillAction("stress");
  const other = await readActivity("drill-owner-b");
  assert.equal(other.filter((entry) => entry.key.startsWith("drill:")).length, 0);
});

test("an empty account has no drill entries", async () => {
  const log = await readActivity("drill-never-used");
  assert.equal(log.filter((entry) => entry.key.startsWith("drill:")).length, 0);
});

for (const bad of ["breathe", "", "STRESS", "stress; drop"]) {
  test(`an unknown drill name is rejected and nothing is logged: ${JSON.stringify(bad)}`, async () => {
    signedInAs = "drill-invalid";
    await assert.rejects(inner.recordDrillAction(bad as "stress"));
    const log = await readActivity("drill-invalid");
    assert.equal(log.filter((entry) => entry.key.startsWith("drill:")).length, 0);
  });
}
