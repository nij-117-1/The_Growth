import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";

// Sleep server actions. The owner comes from the stubbed signed-in identity and the device day is pinned.
let currentUser = "sam";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
require.cache[guardPath] = {
  id: guardPath,
  filename: guardPath,
  loaded: true,
  exports: { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) },
} as unknown as NodeJS.Module;

// revalidatePath needs a running Next request; there is none in a unit test.
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = {
  id: cachePath,
  filename: cachePath,
  loaded: true,
  exports: { revalidatePath: () => undefined },
} as unknown as NodeJS.Module;

const TODAY = "2026-12-25";
const dayPath = path.join(process.cwd(), "src/features/device-day/server.ts");
require.cache[dayPath] = {
  id: dayPath,
  filename: dayPath,
  loaded: true,
  exports: { getDeviceDay: async () => TODAY },
} as unknown as NodeJS.Module;

const actions = require("./actions") as typeof import("./actions");
const store = require("./lib/store") as typeof import("./lib/store");
const pathStore = require("../path/lib/store") as typeof import("../path/lib/store");

const night = (date: string, bed = "22:30", wake = "06:30", quality: number | null = null) => ({ date, bed, wake, quality });

test("saving a night copies its hours into the recovery log for that day", async () => {
  currentUser = "sam-copy";
  const result = await actions.saveNightAction(night("2026-12-24", "23:00", "06:00"));
  assert.equal(result.ok, true);
  const log = (await pathStore.readDayLogs("sam-copy")).find((item) => item.date === "2026-12-24");
  assert.equal(log?.sleepHours, 7);
});

test("saving the same date again replaces the night rather than adding one", async () => {
  currentUser = "sam-replace";
  await actions.saveNightAction(night("2026-12-24", "22:00", "06:00"));
  const again = await actions.saveNightAction(night("2026-12-24", "23:00", "07:00"));
  assert.equal(again.ok && again.data.nights.length, 1);
  assert.equal(again.ok && again.data.nights[0].bed, "23:00");
});

test("a night can be saved for today but not for tomorrow", async () => {
  currentUser = "sam-today";
  assert.equal((await actions.saveNightAction(night(TODAY))).ok, true);
  assert.equal((await actions.saveNightAction(night("2026-12-26"))).ok, false);
});

test("sleep quality must be between 1 and 5 when given", async () => {
  currentUser = "sam-quality";
  for (const quality of [0, 6, 2.5]) {
    const result = await actions.saveNightAction(night("2026-12-24", "22:30", "06:30", quality));
    assert.equal(result.ok, false, `quality ${quality} should be refused`);
  }
  const ok = await actions.saveNightAction(night("2026-12-24", "22:30", "06:30", 4));
  assert.equal(ok.ok && ok.data.nights[0].quality, 4);
});

test("deleting a night also clears its hours from the recovery log", async () => {
  currentUser = "sam-delete-log";
  await actions.saveNightAction(night("2026-12-24", "23:00", "06:00"));
  await actions.deleteNightAction("2026-12-24");
  const log = (await pathStore.readDayLogs("sam-delete-log")).find((item) => item.date === "2026-12-24");
  assert.equal(log?.sleepHours ?? null, null);
});

test("deleting one user's night does not touch another user's night on the same date", async () => {
  currentUser = "sam-owner";
  await actions.saveNightAction(night("2026-12-24"));

  currentUser = "pat-other";
  await actions.saveNightAction(night("2026-12-24", "21:00", "05:00"));
  await actions.deleteNightAction("2026-12-24");
  assert.equal((await store.readBody("pat-other")).nights.length, 0);

  assert.equal((await store.readBody("sam-owner")).nights.length, 1);
});

test("bedtime setting accepts a clock time or nothing, and refuses a bad time", async () => {
  currentUser = "sam-settings";
  const cases: [unknown, boolean][] = [
    [{ age: "adult", bedtime: "22:30" }, true],
    [{ age: "adult", bedtime: null }, true],
    [{ age: "teen", bedtime: "" }, false],
    [{ age: "adult", bedtime: "24:00" }, false],
    [{ age: "child", bedtime: null }, false],
  ];
  for (const [input, expected] of cases) {
    assert.equal((await actions.saveSettingsAction(input)).ok, expected, JSON.stringify(input));
  }
  const kept = await store.readBody("sam-settings");
  assert.deepEqual(kept.settings, { age: "adult", bedtime: null });
});

test("the sleep experiment can be ticked for tonight and unticked again", async () => {
  currentUser = "sam-experiment";
  await actions.startExperimentAction("wind-down");
  const ticked = await actions.toggleExperimentAction();
  assert.deepEqual(ticked.ok && ticked.data.experiment?.done, [TODAY]);
  const unticked = await actions.toggleExperimentAction();
  assert.deepEqual(unticked.ok && unticked.data.experiment?.done, []);
});

test("ticking the experiment with no experiment running changes nothing", async () => {
  currentUser = "sam-no-experiment";
  const result = await actions.toggleExperimentAction();
  assert.equal(result.ok, true);
  assert.equal(result.ok && result.data.experiment, null);
});
