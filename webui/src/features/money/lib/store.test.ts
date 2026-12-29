/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/money/lib/store.test.ts */
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "budget-store-user-data-"));
const store = require("./store") as typeof import("./store");
const userData = require("../../user-data/lib/user-data-store") as typeof import("../../user-data/lib/user-data-store");

const pay = { kind: "in", label: "Pay", amount: 2000 } as const;
const rent = { kind: "out", label: "Rent", amount: 900 } as const;

test("empty state: a user with no stored budget reads as an empty budget", async () => {
  assert.deepEqual(await store.readBudget("nora"), {});
});

test("happy path: an update is read back for the same user", async () => {
  await store.updateBudget("omar", () => ({ "2026-07": [pay, rent] }));
  assert.deepEqual(await store.readBudget("omar"), { "2026-07": [pay, rent] });
});

test("owner scoping: each user's budget is stored separately", async () => {
  await store.updateBudget("pia", () => ({ "2026-07": [rent] }));
  await store.updateBudget("quin", () => ({ "2026-07": [pay] }));
  assert.deepEqual(await store.readBudget("pia"), { "2026-07": [rent] });
  assert.deepEqual(await store.readBudget("quin"), { "2026-07": [pay] });
});

test("an update sees the current stored value, not a stale copy", async () => {
  await store.updateBudget("ruth", () => ({ "2026-07": [pay] }));
  await store.updateBudget("ruth", (budget) => ({ ...budget, "2026-08": [rent] }));
  assert.deepEqual(await store.readBudget("ruth"), { "2026-07": [pay], "2026-08": [rent] });
});

test("error path: a damaged stored shape is cleaned on read, bad months dropped", async () => {
  await userData.writeUserData("sam", "money.budget", {
    "2026-07": [pay],
    "2026-99": [rent],
    "2026-08": "oops",
  });
  assert.deepEqual(await store.readBudget("sam"), { "2026-07": [pay] });
});

test("error path: a non-object stored value reads as an empty budget", async () => {
  await userData.writeUserData("tess", "money.budget", ["2026-07"]);
  assert.deepEqual(await store.readBudget("tess"), {});
});

test("error path: a path-like username is refused and nothing is written", async () => {
  await assert.rejects(store.readBudget("../nobody"), /Invalid username/);
  await assert.rejects(store.updateBudget("../nobody", () => ({})), /Invalid username/);
});

test("an updater that throws writes nothing", async () => {
  await store.updateBudget("uma", () => ({ "2026-07": [pay] }));
  await assert.rejects(
    store.updateBudget("uma", () => {
      throw new Error("boom");
    }),
    /boom/,
  );
  assert.deepEqual(await store.readBudget("uma"), { "2026-07": [pay] });
});
