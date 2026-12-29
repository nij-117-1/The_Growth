/**
 * Server actions for Body and recovery, run for real against a throwaway data folder.
 * Covers saving (one entry per date, input and date rules, the activity entry), deleting one
 * entry and deleting all, and owner scoping: one signed-in user never sees or changes another's
 * entries. The signed-in user, the device day and the activity log are stubbed; the day log store
 * itself is not. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/path/recovery/actions.test.ts
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import type * as Actions from "./actions";
import type * as Store from "../lib/store";
import type { DayLog } from "../types";

const SRC = path.join(process.cwd(), "src");
const TODAY = "2026-03-02";

/** Who is signed in. Changed per test. */
const who = { username: "alice" };
const activityCalls: { kind: "record" | "remove"; username: string; keys: string[] }[] = [];

/** Replaces a module that is loaded through the `@/` alias, before the action file is imported. */
function stubModule(relativePath: string, exportsObject: Record<string, unknown>) {
  const filename = path.join(SRC, relativePath);
  require.cache[filename] = { id: filename, filename, loaded: true, exports: exportsObject } as unknown as NodeModule;
}

// revalidatePath needs a running Next request, which a test does not have. Cache refresh is not tested here.
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => undefined } } as unknown as NodeModule;

stubModule("features/identity/lib/auth-guard.ts", {
  validateIdentity: async () => ({ username: who.username, email: "", groups: [], mustChangePassword: false }),
});
stubModule("features/device-day/server.ts", { getDeviceDay: async () => TODAY });
stubModule("features/activity-log/lib/store.ts", {
  recordActivity: async (username: string, entries: { key: string }[]) => {
    activityCalls.push({ kind: "record", username, keys: entries.map((entry) => entry.key) });
    return true;
  },
  removeActivity: async (username: string, keys: string[]) => {
    activityCalls.push({ kind: "remove", username, keys });
    return true;
  },
});

const actions = require("./actions") as typeof Actions;
const store = require("../lib/store") as typeof Store;

after(() => {
  delete require.cache[cachePath];
  for (const file of ["features/identity/lib/auth-guard.ts", "features/device-day/server.ts", "features/activity-log/lib/store.ts"]) {
    delete require.cache[path.join(SRC, file)];
  }
});

const entry = (date: string, more: Partial<DayLog> = {}) => ({
  date,
  sleepHours: 7,
  soreness: null,
  energy: 4,
  stress: null,
  sessionMinutes: null,
  effort: null,
  pain: false,
  note: "",
  ...more,
});

test("saving a day stores it for the signed-in user and records one activity entry", async () => {
  who.username = "alice";
  const result = await actions.saveDayLogAction(entry(TODAY));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.length, 1);
  assert.equal(result.data[0].date, TODAY);
  assert.equal(result.data[0].energy, 4);
  assert.deepEqual(await store.readDayLogs("alice"), result.data);
  const last = activityCalls.at(-1);
  assert.deepEqual(last, { kind: "record", username: "alice", keys: [`body-log:${TODAY}`] });
});

test("saving the same date again replaces the entry rather than adding one", async () => {
  who.username = "alice";
  const result = await actions.saveDayLogAction(entry(TODAY, { energy: 2 }));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.length, 1);
  assert.equal(result.data[0].energy, 2);
});

test("invalid input and empty entries are refused with a plain message", async () => {
  who.username = "alice";
  const cases: [string, unknown, string][] = [
    ["sleep over 24", entry("2026-02-27", { sleepHours: 25 }), "Sleep must be 0 to 24 hours."],
    ["fraction of a minute", entry("2026-02-27", { sessionMinutes: 1.5 }), "Use whole minutes."],
    ["impossible date", entry("2026-02-30"), "Pick a real date."],
    ["nothing filled in", entry("2026-02-27", { sleepHours: null, energy: null }), "Fill in at least one thing first."],
    ["future day", entry("2026-03-03"), "You cannot log a day that has not happened yet."],
    ["more than two years ago", entry("2024-03-02"), "That day is more than two years ago."],
  ];
  for (const [name, input, message] of cases) {
    const result = await actions.saveDayLogAction(input);
    assert.deepEqual(result, { ok: false, error: message }, name);
  }
  assert.equal((await store.readDayLogs("alice")).length, 1, "nothing refused was stored");
});

test("a non-object input is refused, not stored", async () => {
  who.username = "alice";
  const result = await actions.saveDayLogAction(null);
  assert.equal(result.ok, false);
  assert.equal((await store.readDayLogs("alice")).length, 1);
});

test("another user sees none of alice's entries and cannot delete them", async () => {
  who.username = "bob";
  assert.deepEqual(await store.readDayLogs("bob"), []);
  const removed = await actions.deleteDayLogAction(TODAY);
  assert.equal(removed.ok, true);
  if (removed.ok) assert.deepEqual(removed.data, []);
  assert.equal((await store.readDayLogs("alice")).length, 1, "alice's entry is untouched");
});

test("deleting one date removes only that entry and its activity entry", async () => {
  who.username = "alice";
  await actions.saveDayLogAction(entry("2026-02-27", { energy: 5 }));
  const result = await actions.deleteDayLogAction("2026-02-27");
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(
    result.data.map((log) => log.date),
    [TODAY],
  );
  assert.deepEqual(activityCalls.at(-1), { kind: "remove", username: "alice", keys: ["body-log:2026-02-27"] });
});

test("delete all clears only the signed-in user's entries", async () => {
  who.username = "bob";
  await actions.saveDayLogAction(entry("2026-02-27", { energy: 3 }));
  who.username = "alice";
  const result = await actions.deleteAllDayLogsAction();
  assert.deepEqual(result, { ok: true, data: [] });
  assert.deepEqual(await store.readDayLogs("alice"), []);
  assert.equal((await store.readDayLogs("bob")).length, 1, "bob's entry survives");
  assert.deepEqual(activityCalls.at(-1), { kind: "remove", username: "alice", keys: [`body-log:${TODAY}`] });
});
