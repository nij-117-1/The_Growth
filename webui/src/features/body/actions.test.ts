import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";

// The owner must come from the signed-in identity only, and the device day is pinned so the
// tests do not depend on the clock. Stub both guards, then run the real actions.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
require.cache[guardPath] = {
  id: guardPath,
  filename: guardPath,
  loaded: true,
  exports: { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) },
} as unknown as NodeJS.Module;

const dayPath = path.join(process.cwd(), "src/features/device-day/server.ts");
require.cache[dayPath] = {
  id: dayPath,
  filename: dayPath,
  loaded: true,
  exports: { getDeviceDay: async () => TODAY },
} as unknown as NodeJS.Module;

// revalidatePath needs a Next request store, which a plain test run does not have. Make it a no-op.
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => {} } } as unknown as NodeJS.Module;

const TODAY = "2026-12-25";
const actions = require("./actions") as typeof import("./actions");
const store = require("./lib/store") as typeof import("./lib/store");

const night = (date: string, bed = "22:30", wake = "06:30") => ({ date, bed, wake, quality: null });

test("a valid night is saved for the signed-in user only", async () => {
  currentUser = "amy-sleep";
  const result = await actions.saveNightAction(night("2026-12-24"));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.nights.length, 1);

  currentUser = "ben-sleep";
  assert.equal((await store.readBody("ben-sleep")).nights.length, 0);
  assert.equal((await store.readBody("amy-sleep")).nights.length, 1);
});

test("invalid sleep input is refused with a plain message", async () => {
  currentUser = "amy-invalid";
  const cases: [unknown, string][] = [
    [night("2026-12-24", "25:00"), "Enter a time such as 22:30."],
    [night("2026-02-30"), "Pick a real date."],
    [{ ...night("2026-12-24"), quality: 9 }, ""],
    [null, ""],
  ];
  for (const [input] of cases) {
    const result = await actions.saveNightAction(input);
    assert.equal(result.ok, false);
  }
  assert.equal((await store.readBody("amy-invalid")).nights.length, 0);
});

test("a night after the device day is refused", async () => {
  currentUser = "amy-future";
  const result = await actions.saveNightAction(night("2026-12-26"));
  assert.deepEqual(result, { ok: false, error: "You cannot log a day that has not happened yet." });
});

test("deleting a night removes it for the owner and leaves other nights", async () => {
  currentUser = "amy-delete";
  await actions.saveNightAction(night("2026-12-23"));
  await actions.saveNightAction(night("2026-12-24"));
  const result = await actions.deleteNightAction("2026-12-23");
  assert.equal(result.ok, true);
  const dates = (await store.readBody("amy-delete")).nights.map((item) => item.date);
  assert.deepEqual(dates, ["2026-12-24"]);
});

test("water moves one glass at a time, never below zero or above thirty", async () => {
  currentUser = "amy-water";
  const bad = await actions.addWaterAction(2);
  assert.deepEqual(bad, { ok: false, error: "Add or remove one glass." });

  const down = await actions.addWaterAction(-1);
  assert.equal(down.ok && down.data.water.find((item) => item.date === TODAY)?.glasses, 0);

  for (let i = 0; i < 35; i += 1) await actions.addWaterAction(1);
  const full = await store.readBody("amy-water");
  assert.equal(full.water.find((item) => item.date === TODAY)?.glasses, 30);
});

test("unknown plate habits and experiments are refused", async () => {
  currentUser = "amy-lists";
  assert.equal((await actions.togglePlateAction("not-a-habit")).ok, false);
  assert.equal((await actions.startExperimentAction("not-an-experiment")).ok, false);

  const started = await actions.startExperimentAction("no-phone");
  assert.equal(started.ok && started.data.experiment?.id, "no-phone");
  const stopped = await actions.startExperimentAction(null);
  assert.equal(stopped.ok && stopped.data.experiment, null);
});

test("a self-check needs at least one result", async () => {
  currentUser = "amy-check";
  const empty = await actions.saveCheckAction({ date: TODAY, results: {} });
  assert.deepEqual(empty, { ok: false, error: "Fill in at least one test." });

  const saved = await actions.saveCheckAction({ date: TODAY, results: { pushups: 0 } });
  assert.equal(saved.ok, true);
  assert.equal((await store.readBody("amy-check")).checks.length, 1);
});

test("movement minutes must be a whole number from 1 to 600", async () => {
  currentUser = "amy-move";
  const cases = [0, -5, 601, 2.5];
  for (const minutes of cases) {
    const result = await actions.addMoveAction({ date: TODAY, kind: "walk", minutes });
    assert.equal(result.ok, false, `minutes ${minutes} should be refused`);
  }
  assert.equal((await store.readBody("amy-move")).moves.length, 0);
});

test("a movement entry more than a day ahead is refused, and a valid one is saved", async () => {
  currentUser = "amy-move-date";
  const ahead = await actions.addMoveAction({ date: "2026-12-27", kind: "walk", minutes: 20 });
  assert.deepEqual(ahead, { ok: false, error: "You cannot log a day that has not happened yet." });

  const ok = await actions.addMoveAction({ date: TODAY, kind: "walk", minutes: 20 });
  assert.equal(ok.ok, true);
  assert.equal(ok.ok && ok.data.moves[0].minutes, 20);
});

test("another user's movement entry cannot be deleted", async () => {
  currentUser = "owner-move";
  const added = await actions.addMoveAction({ date: TODAY, kind: "strength", minutes: 30 });
  assert.equal(added.ok, true);
  const id = added.ok ? added.data.moves[0].id : "";

  currentUser = "intruder-move";
  const result = await actions.deleteMoveAction(id);
  assert.deepEqual(result, { ok: false, error: "That entry is already gone. Reload the page." });

  currentUser = "owner-move";
  assert.equal((await store.readBody("owner-move")).moves.length, 1);
});
