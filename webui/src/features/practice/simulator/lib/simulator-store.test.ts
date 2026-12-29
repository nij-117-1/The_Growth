/**
 * Tests for the custom-simulator store: owner and subject scoping, built-in items kept out of the
 * file, and invalid items written back unchanged. Uses the DATA_DIR temp folder from the test runner.
 * Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/practice/simulator/lib/simulator-store.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { dataDir } from "@/lib/data-dir";
import type { Simulator } from "../types";
import {
  deleteCustomSimulator,
  getCustomSimulator,
  listCustomSimulators,
  saveCustomSimulator,
  setCustomSimulatorActive,
} from "./simulator-store";

const FILE = "practice-simulators.json";
const alice = { activeId: "skill-python", legacyId: "skill-python" };
const bob = { activeId: "skill-python", legacyId: "skill-python" };
const aliceOtherSkill = { activeId: "skill-maths", legacyId: "skill-python" };

function sim(id: string, owner: string, day: number, overrides: Partial<Simulator> = {}): Simulator {
  const stamp = `2026-03-${String(day).padStart(2, "0")}T09:00:00.000Z`;
  return {
    id,
    name: `Desk ${id}`,
    field: "Hospitality",
    summary: "A kitchen during service.",
    role: "Expediter who calls orders.",
    environmentRules: "Tickets print in order; the grill runs late when stock is short.",
    stateGuide: "Open tickets, stock levels, and clock time.",
    taskStyle: "Clear the queue without a missed ticket.",
    exampleInputs: ["Call table 4 to the pass"],
    source: "custom",
    owner,
    masterSubjectId: "skill-python",
    active: true,
    createdAt: stamp,
    updatedAt: stamp,
    ...overrides,
  };
}

/** Writes the raw store file directly, so tests can plant items the schema rejects. */
async function writeRawStore(items: unknown[]): Promise<void> {
  await mkdir(dataDir(), { recursive: true });
  await writeFile(path.join(dataDir(), FILE), JSON.stringify({ simulators: items }), "utf8");
}

async function readRawStore(): Promise<{ simulators: unknown[] }> {
  return JSON.parse(await readFile(path.join(dataDir(), FILE), "utf8")) as { simulators: unknown[] };
}

test("an empty store lists nothing for any owner", async () => {
  await writeRawStore([]);
  assert.deepEqual(await listCustomSimulators("alice@example.com", alice), []);
});

test("an owner sees their own simulator in the active subject, and no one else's", async () => {
  await writeRawStore([]);
  await saveCustomSimulator(sim("s-owner-1", "alice@example.com", 1), "alice@example.com", alice);
  await saveCustomSimulator(sim("s-owner-2", "bob@example.com", 2), "bob@example.com", bob);

  const aliceList = await listCustomSimulators("alice@example.com", alice);
  assert.deepEqual(aliceList.map((item) => item.id), ["s-owner-1"]);
  const bobList = await listCustomSimulators("bob@example.com", bob);
  assert.deepEqual(bobList.map((item) => item.id), ["s-owner-2"]);
});

test("a simulator saved under one skill is hidden under another skill", async () => {
  await writeRawStore([]);
  await saveCustomSimulator(sim("s-subject-1", "alice@example.com", 1), "alice@example.com", alice);
  assert.deepEqual(await listCustomSimulators("alice@example.com", aliceOtherSkill), []);
});

test("listing returns the newest simulator first", async () => {
  await writeRawStore([]);
  await saveCustomSimulator(sim("s-old", "alice@example.com", 1), "alice@example.com", alice);
  await saveCustomSimulator(sim("s-new", "alice@example.com", 9), "alice@example.com", alice);
  const ids = (await listCustomSimulators("alice@example.com", alice)).map((item) => item.id);
  assert.deepEqual(ids, ["s-new", "s-old"]);
});

test("another owner cannot get a simulator by id", async () => {
  await writeRawStore([]);
  await saveCustomSimulator(sim("s-get-1", "alice@example.com", 1), "alice@example.com", alice);
  assert.equal(await getCustomSimulator("bob@example.com", bob, "s-get-1"), null);
  assert.equal((await getCustomSimulator("alice@example.com", alice, "s-get-1"))?.id, "s-get-1");
});

test("saving over another owner's simulator id is refused and leaves theirs unchanged", async () => {
  await writeRawStore([]);
  await saveCustomSimulator(sim("s-take-1", "alice@example.com", 1, { name: "Alice's desk" }), "alice@example.com", alice);
  await assert.rejects(
    saveCustomSimulator(sim("s-take-1", "bob@example.com", 2, { name: "Bob's overwrite" }), "bob@example.com", bob),
    { message: "This simulator was not found." },
  );
  const alices = await getCustomSimulator("alice@example.com", alice, "s-take-1");
  assert.equal(alices?.name, "Alice's desk");
});

test("the owner can turn a simulator off and on, and another owner cannot", async () => {
  await writeRawStore([]);
  await saveCustomSimulator(sim("s-toggle-1", "alice@example.com", 1), "alice@example.com", alice);
  const now = "2026-03-10T10:00:00.000Z";

  assert.equal(await setCustomSimulatorActive("bob@example.com", bob, "s-toggle-1", false, now), null);
  assert.equal((await getCustomSimulator("alice@example.com", alice, "s-toggle-1"))?.active, true);

  const off = await setCustomSimulatorActive("alice@example.com", alice, "s-toggle-1", false, now);
  assert.equal(off?.active, false);
  assert.equal(off?.updatedAt, now);
  assert.equal((await getCustomSimulator("alice@example.com", alice, "s-toggle-1"))?.active, false);
});

test("delete removes only the owner's simulator", async () => {
  await writeRawStore([]);
  await saveCustomSimulator(sim("s-del-1", "alice@example.com", 1), "alice@example.com", alice);

  assert.equal(await deleteCustomSimulator("bob@example.com", bob, "s-del-1"), false);
  assert.ok(await getCustomSimulator("alice@example.com", alice, "s-del-1"));

  assert.equal(await deleteCustomSimulator("alice@example.com", alice, "s-del-1"), true);
  assert.equal(await getCustomSimulator("alice@example.com", alice, "s-del-1"), null);
});

test("built-in items in the file are not listed as custom, but are kept when the file is written", async () => {
  const builtinRow = sim("s-builtin-row", "alice@example.com", 1, { source: "builtin" });
  await writeRawStore([builtinRow]);

  assert.deepEqual(await listCustomSimulators("alice@example.com", alice), []);

  await saveCustomSimulator(sim("s-after-builtin", "alice@example.com", 2), "alice@example.com", alice);
  const raw = await readRawStore();
  const ids = raw.simulators.map((row) => (row as { id: string }).id);
  assert.ok(ids.includes("s-builtin-row"), "the unlisted row must still be in the file");
  assert.ok(ids.includes("s-after-builtin"));
});

test("an invalid item in the file is preserved unchanged when another simulator is saved", async () => {
  const broken = { id: "s-broken", owner: "alice@example.com", note: "written by a newer version" };
  await writeRawStore([broken]);

  await saveCustomSimulator(sim("s-next", "alice@example.com", 3), "alice@example.com", alice);

  const raw = await readRawStore();
  assert.deepEqual(raw.simulators[0], broken);
  const listed = await listCustomSimulators("alice@example.com", alice);
  assert.deepEqual(listed.map((item) => item.id), ["s-next"]);
});
