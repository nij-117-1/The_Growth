/**
 * Tests for the bounce-back server actions: saving, refusing bad input, trying again, deleting one entry,
 * and the activity log entries they write. The owner comes from a stubbed identity. Fake users only.
 * Run from webui/ with: node /tmp/opencode/run-test.cjs src/features/gym/feel/actions/bounce-back.test.ts
 */
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { readActivity } from "@/features/activity-log/lib/store";
import { readInner } from "../lib/inner-store";

let signedInAs = "bounce-amy";

let inner: typeof import("./inner");
before(async () => {
  const guard = (await import("@/features/identity/lib/auth-guard")) as unknown as { validateIdentity: unknown };
  guard.validateIdentity = async () => ({ username: signedInAs, email: "", groups: [], mustChangePassword: false });
  inner = await import("./inner");
});

const full = { happened: "Missed the bus", mine: "Left late", notMine: "Traffic jam", next: "Set an alarm" };

test("a saved bounce-back starts untried, with no result, and is stored for its owner", async () => {
  signedInAs = "bounce-start";
  const saved = await inner.saveBounceAction(full);
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.happened, "Missed the bus");
  assert.equal(saved.data.result, null);
  assert.equal(saved.data.triedAt, null);
  assert.ok(saved.data.id.length > 0);
  const data = await readInner("bounce-start");
  assert.equal(data.bounces.length, 1);
  assert.equal(data.bounces[0].id, saved.data.id);
});

test("saving a bounce-back writes no activity entry", async () => {
  signedInAs = "bounce-no-log";
  await inner.saveBounceAction(full);
  const log = await readActivity("bounce-no-log");
  assert.equal(log.filter((entry) => entry.key.startsWith("bounces:")).length, 0);
});

test("the two optional questions may be left empty and are stored as empty text", async () => {
  signedInAs = "bounce-optional";
  const saved = await inner.saveBounceAction({ happened: "Lost the match", mine: "", notMine: "", next: "Warm up longer" });
  assert.equal(saved.ok, true);
  const kept = (await readInner("bounce-optional")).bounces[0];
  assert.equal(kept.mine, "");
  assert.equal(kept.notMine, "");
});

test("text is trimmed before it is stored", async () => {
  signedInAs = "bounce-trim";
  await inner.saveBounceAction({ happened: "  Late report  ", mine: "", notMine: "", next: "  Start on Monday " });
  const kept = (await readInner("bounce-trim")).bounces[0];
  assert.equal(kept.happened, "Late report");
  assert.equal(kept.next, "Start on Monday");
});

const invalid: [string, Record<string, string>][] = [
  ["the happened answer is missing", { ...full, happened: "" }],
  ["the happened answer is only spaces", { ...full, happened: "   " }],
  ["the next step is missing", { ...full, next: "" }],
  ["the next step is only spaces", { ...full, next: "\n\t " }],
  ["the happened answer is over 1000 characters", { ...full, happened: "x".repeat(1001) }],
];

for (const [name, input] of invalid) {
  test(`a bounce-back is refused when ${name}, and nothing is stored`, async () => {
    signedInAs = `bounce-invalid-${name.replace(/\W+/g, "-")}`;
    const result = await inner.saveBounceAction(input as typeof full);
    assert.deepEqual(result, { ok: false, error: "Fill in the needed answers first." });
    assert.equal((await readInner(signedInAs)).bounces.length, 0);
  });
}

test("trying a bounce-back again records the result and writes one activity entry", async () => {
  signedInAs = "bounce-try";
  const saved = await inner.saveBounceAction(full);
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  const tried = await inner.tryBounceAction(saved.data.id, "Set the alarm, it worked");
  assert.equal(tried.ok, true);
  const kept = (await readInner("bounce-try")).bounces[0];
  assert.equal(kept.result, "Set the alarm, it worked");
  assert.notEqual(kept.triedAt, null);
  const log = await readActivity("bounce-try");
  const entries = log.filter((entry) => entry.key === `bounces:${saved.data.id}`);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].label, "Tried again");
});

test("the result of a try may be left empty, because trying is what counts", async () => {
  signedInAs = "bounce-try-empty";
  const saved = await inner.saveBounceAction(full);
  if (!saved.ok) assert.fail("save failed");
  const tried = await inner.tryBounceAction(saved.data.id, "");
  assert.equal(tried.ok, true);
  assert.equal((await readInner("bounce-try-empty")).bounces[0].result, "");
});

test("deleting one bounce-back removes only that entry and its activity entry", async () => {
  signedInAs = "bounce-delete";
  const first = await inner.saveBounceAction({ ...full, happened: "First thing" });
  const second = await inner.saveBounceAction({ ...full, happened: "Second thing" });
  if (!first.ok || !second.ok) assert.fail("save failed");
  await inner.tryBounceAction(first.data.id, "Done");

  const removed = await inner.deleteInnerAction("bounces", first.data.id);
  assert.deepEqual(removed, { ok: true, data: null });
  const data = await readInner("bounce-delete");
  assert.deepEqual(data.bounces.map((b) => b.id), [second.data.id]);
  const log = await readActivity("bounce-delete");
  assert.equal(log.filter((entry) => entry.key === `bounces:${first.data.id}`).length, 0);
});

test("another user cannot delete your bounce-back by its id", async () => {
  signedInAs = "bounce-owner";
  const saved = await inner.saveBounceAction(full);
  if (!saved.ok) assert.fail("save failed");

  signedInAs = "bounce-intruder";
  await inner.deleteInnerAction("bounces", saved.data.id);
  assert.equal((await readInner("bounce-owner")).bounces.length, 1);
});

test("the bounce list can be cleared while the other kinds stay", async () => {
  signedInAs = "bounce-clear";
  await inner.saveBounceAction(full);
  await inner.saveNoteAction({ text: "Noticed the rain stopped" });
  const cleared = await inner.deleteInnerAction("bounces", null);
  assert.equal(cleared.ok, true);
  const data = await readInner("bounce-clear");
  assert.deepEqual(data.bounces, []);
  assert.equal(data.notes.length, 1);
});
