/**
 * Tests for the simulator run store: owner and subject scoping, refusing to overwrite another
 * owner's run, and the per-owner cap. Uses the DATA_DIR temp folder from the test runner.
 * Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/practice/simulator/lib/store.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { dataDir } from "@/lib/data-dir";
import type { SimRun, Simulator } from "../types";
import { deleteRun, getRun, listRuns, MAX_RUNS, saveRun } from "./store";

const FILE = "practice-simulator.json";
const alice = { activeId: "skill-python", legacyId: "skill-python" };
const bob = { activeId: "skill-python", legacyId: "skill-python" };
const aliceOtherSkill = { activeId: "skill-maths", legacyId: "skill-python" };

const SIMULATOR: Simulator = {
  id: "builtin-kitchen",
  name: "Kitchen pass",
  field: "Hospitality",
  summary: "A kitchen during service.",
  role: "Expediter who calls orders.",
  environmentRules: "Tickets print in order.",
  stateGuide: "Open tickets and stock.",
  taskStyle: "Clear the queue.",
  exampleInputs: [],
  source: "builtin",
  owner: null,
  masterSubjectId: null,
  active: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function run(id: string, owner: string, day: number, overrides: Partial<SimRun> = {}): SimRun {
  const stamp = `2026-03-${String(day).padStart(2, "0")}T09:00:00.000Z`;
  return {
    id,
    owner,
    masterSubjectId: "skill-python",
    simulator: SIMULATOR,
    difficulty: "easy",
    state: { session: "Pass, service", objects: [] },
    task: { title: "Clear table 4", goal: "Send table 4's order to the grill.", successCriteria: "Ticket sent." },
    taskDone: false,
    pastTasks: ["Clear table 4"],
    tasksPassed: 0,
    hintsUsed: 0,
    goalChecks: 0,
    transcript: [],
    feedback: "",
    debrief: "",
    revealed: false,
    createdAt: stamp,
    updatedAt: stamp,
    ...overrides,
  };
}

async function writeRawRuns(runs: unknown[]): Promise<void> {
  await mkdir(dataDir(), { recursive: true });
  await writeFile(path.join(dataDir(), FILE), JSON.stringify({ runs }), "utf8");
}

async function readRawRuns(): Promise<{ runs: unknown[] }> {
  return JSON.parse(await readFile(path.join(dataDir(), FILE), "utf8")) as { runs: unknown[] };
}

test("an empty store lists no runs", async () => {
  await writeRawRuns([]);
  assert.deepEqual(await listRuns("alice@example.com", alice), []);
});

test("an owner sees only their own runs in the active subject", async () => {
  await writeRawRuns([]);
  await saveRun(run("r-alice", "alice@example.com", 1), "alice@example.com", alice);
  await saveRun(run("r-bob", "bob@example.com", 2), "bob@example.com", bob);
  assert.deepEqual((await listRuns("alice@example.com", alice)).map((item) => item.id), ["r-alice"]);
  assert.deepEqual((await listRuns("bob@example.com", bob)).map((item) => item.id), ["r-bob"]);
});

test("runs from one skill do not show under another skill", async () => {
  await writeRawRuns([]);
  await saveRun(run("r-skill-1", "alice@example.com", 1), "alice@example.com", alice);
  assert.deepEqual(await listRuns("alice@example.com", aliceOtherSkill), []);
});

test("runs are listed most recently updated first", async () => {
  await writeRawRuns([]);
  await saveRun(run("r-early", "alice@example.com", 2), "alice@example.com", alice);
  await saveRun(run("r-late", "alice@example.com", 8), "alice@example.com", alice);
  assert.deepEqual((await listRuns("alice@example.com", alice)).map((item) => item.id), ["r-late", "r-early"]);
});

test("getRun returns the owner's run and null for another owner", async () => {
  await writeRawRuns([]);
  await saveRun(run("r-get", "alice@example.com", 1), "alice@example.com", alice);
  assert.equal((await getRun("alice@example.com", alice, "r-get"))?.id, "r-get");
  assert.equal(await getRun("bob@example.com", bob, "r-get"), null);
  assert.equal(await getRun("alice@example.com", alice, "r-missing"), null);
});

test("saving over another owner's run is refused and leaves theirs unchanged", async () => {
  await writeRawRuns([]);
  await saveRun(run("r-steal", "alice@example.com", 1, { hintsUsed: 0 }), "alice@example.com", alice);
  await assert.rejects(
    saveRun(run("r-steal", "bob@example.com", 2, { hintsUsed: 9 }), "bob@example.com", bob),
    { message: "This run was not found." },
  );
  assert.equal((await getRun("alice@example.com", alice, "r-steal"))?.hintsUsed, 0);
});

test("saving an existing run replaces it in place", async () => {
  await writeRawRuns([]);
  await saveRun(run("r-update", "alice@example.com", 1), "alice@example.com", alice);
  await saveRun(run("r-update", "alice@example.com", 4, { hintsUsed: 2 }), "alice@example.com", alice);
  const runs = await listRuns("alice@example.com", alice);
  assert.equal(runs.length, 1);
  assert.equal(runs[0].hintsUsed, 2);
});

test("delete removes only the owner's run", async () => {
  await writeRawRuns([]);
  await saveRun(run("r-del", "alice@example.com", 1), "alice@example.com", alice);
  assert.equal(await deleteRun("bob@example.com", bob, "r-del"), false);
  assert.ok(await getRun("alice@example.com", alice, "r-del"));
  assert.equal(await deleteRun("alice@example.com", alice, "r-del"), true);
  assert.equal(await getRun("alice@example.com", alice, "r-del"), null);
});

test("the per-owner cap drops only that owner's oldest runs, never another owner's", async () => {
  const filled = Array.from({ length: MAX_RUNS }, (_, index) =>
    run(`r-cap-${index}`, "alice@example.com", 1, {
      updatedAt: `2026-02-01T00:00:00.${String(index).padStart(3, "0")}Z`,
    }),
  );
  await writeRawRuns([run("r-bob-keep", "bob@example.com", 1), ...filled]);

  await saveRun(run("r-cap-new", "alice@example.com", 20), "alice@example.com", alice);

  const aliceRuns = await listRuns("alice@example.com", alice);
  assert.equal(aliceRuns.length, MAX_RUNS);
  assert.ok(aliceRuns.some((item) => item.id === "r-cap-new"), "the run just saved is kept");
  assert.equal(aliceRuns.some((item) => item.id === "r-cap-0"), false, "the oldest run is evicted");

  const bobRuns = await listRuns("bob@example.com", bob);
  assert.deepEqual(bobRuns.map((item) => item.id), ["r-bob-keep"]);
});
