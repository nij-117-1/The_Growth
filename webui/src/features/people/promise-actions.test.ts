/**
 * Tests for the Promises server actions (add, check, delete): input checks, status rules, owner scoping,
 * and refusal when nobody is signed in. The signed-in user comes from the session cookie, which does not
 * exist outside a request, so the identity guard is stubbed; the actions and the store run for real.
 * Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/people/promise-actions.test.ts
 */
import assert from "node:assert/strict";
import path from "node:path";
import { after, test } from "node:test";

let currentUser: string | null = "pat-alice";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = {
  validateIdentity: async () => {
    if (!currentUser) throw new Error("NEXT_REDIRECT: no session");
    return { username: currentUser, email: "", groups: [], mustChangePassword: false };
  },
};
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

const actions = require("./actions") as typeof import("./actions");
const { promises } = require("./lib/store") as typeof import("./lib/store");

after(() => {
  delete require.cache[guardPath];
});

const DAY = /^\d{4}-\d{2}-\d{2}$/;

test("add: a promise is trimmed, starts open, and is given a date", async () => {
  currentUser = "pat-add";
  const result = await actions.addPromiseAction("  Send Sam the notes  ");
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const [item] = result.data;
  assert.equal(item.text, "Send Sam the notes");
  assert.equal(item.status, "open");
  assert.match(item.createdDay, DAY);
  assert.equal(item.checkedDay, item.createdDay);
  assert.deepEqual(await promises.read("pat-add"), result.data);
});

test("add: empty, blank, or over-long text is refused and nothing is saved", async () => {
  currentUser = "pat-invalid";
  for (const bad of ["", "    ", "x".repeat(201)]) {
    const result = await actions.addPromiseAction(bad);
    assert.equal(result.ok, false, `expected refusal for ${bad.length} chars`);
  }
  assert.deepEqual(await promises.read("pat-invalid"), []);
});

test("check: kept and missed change the status and stamp the check day", async () => {
  currentUser = "pat-check";
  const added = await actions.addPromiseAction("Call Gran on Sunday");
  assert.equal(added.ok, true);
  if (!added.ok) return;
  const id = added.data[0].id;

  const kept = await actions.checkPromiseAction(id, "kept");
  assert.equal(kept.ok, true);
  if (kept.ok) {
    assert.equal(kept.data[0].status, "kept");
    assert.match(kept.data[0].checkedDay, DAY);
  }

  const missed = await actions.checkPromiseAction(id, "missed");
  assert.equal(missed.ok, true);
  if (missed.ok) assert.equal(missed.data[0].status, "missed");

  const reopened = await actions.checkPromiseAction(id, "open");
  assert.equal(reopened.ok, true);
  if (reopened.ok) assert.equal(reopened.data[0].status, "open");
});

test("check: an unknown status is refused and the stored status is unchanged", async () => {
  currentUser = "pat-badstatus";
  const added = await actions.addPromiseAction("Water the plants");
  if (!added.ok) assert.fail("setup failed");
  const id = added.data[0].id;
  const result = await actions.checkPromiseAction(id, "done" as "kept");
  assert.equal(result.ok, false);
  assert.equal((await promises.read("pat-badstatus"))[0].status, "open");
});

test("delete: removes only the signed-in user's promise", async () => {
  currentUser = "pat-owner";
  const mine = await actions.addPromiseAction("Return the book");
  if (!mine.ok) assert.fail("setup failed");
  const id = mine.data[0].id;

  currentUser = "pat-stranger";
  const attempt = await actions.deletePromiseAction(id);
  assert.equal(attempt.ok, true);
  assert.deepEqual(await promises.read("pat-stranger"), []);

  currentUser = "pat-owner";
  assert.equal((await promises.read("pat-owner")).length, 1);
  const removed = await actions.deletePromiseAction(id);
  assert.equal(removed.ok, true);
  if (removed.ok) assert.deepEqual(removed.data, []);
});

test("owner scope: one user's promises never appear in another user's list", async () => {
  currentUser = "pat-one";
  await actions.addPromiseAction("Book the dentist");
  currentUser = "pat-two";
  const result = await actions.addPromiseAction("Feed the cat");
  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.data.map((p) => p.text), ["Feed the cat"]);
  currentUser = "pat-one";
  const mine = await promises.read("pat-one");
  assert.deepEqual(mine.map((p) => p.text), ["Book the dentist"]);
});

test("no session: every promise action is refused and writes nothing", async () => {
  currentUser = null;
  const added = await actions.addPromiseAction("Should not save");
  assert.equal(added.ok, false);
  const checked = await actions.checkPromiseAction("any-id", "kept");
  assert.equal(checked.ok, false);
  const deleted = await actions.deletePromiseAction("any-id");
  assert.equal(deleted.ok, false);
  currentUser = "pat-alice";
});
