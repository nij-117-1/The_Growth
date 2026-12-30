/**
 * Tests for the Confidence Builder per-user store. Each run uses its own temp USER_DATA_DIR.
 * Each test uses its own usernames, so files from one test cannot affect another.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, promises as fs } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { writeUserData } from "@/features/user-data/lib/user-data-store";
import { CONFIDENCE_DEFAULTS } from "../options";
import type { ConfidenceSet, ConfidenceTask } from "../types";
import { EMPTY_LOG, startRound } from "./log";
import { changeLog, changeSets, loadLog, loadSets, LOG_NAMESPACE, SETS_NAMESPACE } from "./store";

// Fresh folder per run: stored usernames repeat across runs, so a shared folder would leak old data into later runs.
const dataRoot = mkdtempSync(path.join(tmpdir(), "confidence-user-data-"));
process.env.USER_DATA_DIR = dataRoot;

const TASK: ConfidenceTask = {
  title: "Greet a neighbour",
  why: "Small hellos build comfort.",
  steps: ["Smile", "Say hello"],
  successSign: "You said hello first.",
};

function setFor(id: string, updatedAt = "2026-03-02T09:00:00.000Z"): ConfidenceSet {
  return {
    id,
    form: { ...CONFIDENCE_DEFAULTS, focus: "everyday", comfort: "medium" },
    result: { tasks: [TASK], coachNote: "Take your time." },
    createdAt: updatedAt,
    updatedAt,
  };
}

test("a user with no saved data gets an empty log and no sets", async () => {
  assert.deepEqual(await loadLog("store-new-user"), EMPTY_LOG);
  assert.deepEqual(await loadSets("store-new-user"), []);
});

test("changes to the log are saved and read back", async () => {
  const user = "store-log-user";
  const started = await changeLog(user, (log) => startRound(log, TASK, "everyday", "2026-03-02T09:00:00.000Z"));
  assert.equal(started.active?.task.title, TASK.title);
  const reloaded = await loadLog(user);
  assert.equal(reloaded.active?.focus, "everyday");
  assert.equal(reloaded.active?.startedAt, "2026-03-02T09:00:00.000Z");
});

test("a log change that throws writes nothing", async () => {
  const user = "store-throw-user";
  await changeLog(user, (log) => startRound(log, TASK, "ask", "2026-03-02T09:00:00.000Z"));
  await assert.rejects(
    changeLog(user, () => {
      throw new Error("boom");
    }),
    { message: "boom" },
  );
  assert.equal((await loadLog(user)).active?.focus, "ask");
});

test("saved sets are read back in the order they were stored; sorting is the caller's job", async () => {
  const user = "store-sets-user";
  await changeSets(user, (sets) => [setFor("set-a"), ...sets]);
  await changeSets(user, (sets) => [setFor("set-b"), ...sets]);
  const sets = await loadSets(user);
  assert.deepEqual(sets.map((set) => set.id), ["set-b", "set-a"]);
  assert.equal(sets[0].result.tasks[0].title, TASK.title);
});

test("saved data is kept per user, so one user cannot read another user's sets or log", async () => {
  const owner = "store-owner-a";
  const other = "store-owner-b";
  await changeSets(owner, (sets) => [setFor("private-set"), ...sets]);
  await changeLog(owner, (log) => startRound(log, TASK, "ask", "2026-03-02T09:00:00.000Z"));

  assert.deepEqual(await loadSets(other), []);
  assert.deepEqual(await loadLog(other), EMPTY_LOG);
  assert.equal((await loadSets(owner))[0].id, "private-set");
});

test("deleting a set for one user leaves the same id for another user alone", async () => {
  const owner = "store-del-a";
  const other = "store-del-b";
  await changeSets(owner, () => [setFor("shared-id")]);
  await changeSets(other, () => [setFor("shared-id")]);
  await changeSets(owner, (sets) => sets.filter((set) => set.id !== "shared-id"));
  assert.deepEqual(await loadSets(owner), []);
  assert.equal((await loadSets(other))[0].id, "shared-id");
});

test("concurrent set saves from one user do not lose each other's changes", async () => {
  const user = "store-concurrent-user";
  await Promise.all(Array.from({ length: 8 }, (_, index) => changeSets(user, (sets) => [setFor(`c-${index}`), ...sets])));
  const ids = (await loadSets(user)).map((set) => set.id).sort();
  assert.deepEqual(ids, Array.from({ length: 8 }, (_, index) => `c-${index}`).sort());
});

test("broken stored sets are dropped when loaded", async () => {
  const user = "store-broken-user";
  await writeUserData(user, SETS_NAMESPACE, [setFor("good"), { form: {} }, "junk", null]);
  const sets = await loadSets(user);
  assert.deepEqual(sets.map((set) => set.id), ["good"]);
});

test("a stored log that is valid JSON but not an object loads as an empty log", async () => {
  const user = "store-string-user";
  await writeUserData(user, LOG_NAMESPACE, "not a log object");
  assert.deepEqual(await loadLog(user), EMPTY_LOG);
});

test("a corrupt log file throws instead of loading as empty, so a later save cannot erase it", async () => {
  const user = "store-corrupt-user";
  const folder = path.join(dataRoot, user);
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, `${LOG_NAMESPACE}.json`), "{ not json");
  await assert.rejects(loadLog(user));
  await assert.rejects(changeLog(user, (log) => log));
  assert.equal(await fs.readFile(path.join(folder, `${LOG_NAMESPACE}.json`), "utf8"), "{ not json");
});

test("a username that could escape the user folder is refused", async () => {
  for (const bad of ["../other", "a/b", "..", ""]) {
    await assert.rejects(loadLog(bad), /Invalid username/, bad);
    await assert.rejects(loadSets(bad), /Invalid username/, bad);
  }
});
