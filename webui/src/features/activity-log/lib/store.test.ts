// Checks the per-user activity log store: each user sees only their own entries,
// a damaged file is never overwritten, and bad usernames are refused.
import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { ActivityEntry } from "../types";
import { readActivity, readQuestSettings, recordActivity, removeActivity, writeQuestSettings } from "./store";
import { dataDir } from "@/lib/data-dir";

const DAY = "2026-03-10";

const entry = (key: string, extra: Partial<ActivityEntry> = {}): ActivityEntry => ({
  key,
  day: DAY,
  at: null,
  source: "tasks",
  area: "discipline",
  proof: "self",
  label: "Task",
  ...extra,
});

const fileFor = (username: string) => path.join(dataDir(), "user-data", username, "activity-log.json");

test("empty state: a new user has an empty log and default Quest settings", async () => {
  assert.deepEqual(await readActivity("empty-user"), []);
  assert.deepEqual(await readQuestSettings("empty-user"), { system: false, ui: false });
});

test("owner scoping: each user's completions stay with that user", async () => {
  assert.equal(await recordActivity("alice-scope", [entry("tasks:1")]), true);
  assert.equal(await recordActivity("bob-scope", [entry("tasks:2")]), true);

  const alice = await readActivity("alice-scope");
  const bob = await readActivity("bob-scope");
  assert.deepEqual(alice.map((item) => item.key), ["tasks:1"]);
  assert.deepEqual(bob.map((item) => item.key), ["tasks:2"]);
});

test("owner scoping: removing a completion only affects the signed-in user", async () => {
  await recordActivity("carol-scope", [entry("habits:9")]);
  await recordActivity("dan-scope", [entry("habits:9")]);

  assert.equal(await removeActivity("carol-scope", ["habits:9"]), true);
  assert.deepEqual(await readActivity("carol-scope"), []);
  assert.deepEqual((await readActivity("dan-scope")).map((item) => item.key), ["habits:9"]);
});

test("boundary: an empty list to record or remove is a no-op that succeeds", async () => {
  assert.equal(await recordActivity("erin-noop", []), true);
  assert.equal(await removeActivity("erin-noop", []), true);
  assert.deepEqual(await readActivity("erin-noop"), []);
});

test("error path: a damaged file is reported and is never overwritten by a write", async () => {
  const damaged = "{\"not\": \"a list\"}";
  await fs.mkdir(path.dirname(fileFor("frank-damaged")), { recursive: true });
  await fs.writeFile(fileFor("frank-damaged"), damaged, "utf8");

  await assert.rejects(readActivity("frank-damaged"), /damaged/);
  assert.equal(await recordActivity("frank-damaged", [entry("tasks:5")]), false);
  assert.equal(await fs.readFile(fileFor("frank-damaged"), "utf8"), damaged);
});

test("invalid input: a username that could escape the user folder is refused", async () => {
  await assert.rejects(readActivity("../other"), /Invalid username/);
  assert.equal(await recordActivity("../other", [entry("tasks:6")]), false);
  await assert.rejects(fs.access(path.join(dataDir(), "user-data", "other", "activity-log.json")));
});

test("owner scoping: Quest settings chosen by one user do not change another user's", async () => {
  await writeQuestSettings("gina-settings", { system: true, ui: true });
  assert.deepEqual(await readQuestSettings("gina-settings"), { system: true, ui: true });
  assert.deepEqual(await readQuestSettings("hugo-settings"), { system: false, ui: false });
});
