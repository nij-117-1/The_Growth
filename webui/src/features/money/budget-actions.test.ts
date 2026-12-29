/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/money/budget-actions.test.ts */
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

// The owner must come from the signed-in identity only. Stub the guard and the device day, then run the real actions.
let currentUser: string | null = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = {
  validateIdentity: async () => {
    if (!currentUser) throw new Error("Not signed in");
    return { username: currentUser, email: "", groups: [], mustChangePassword: false };
  },
};
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

const dayPath = path.join(process.cwd(), "src/features/device-day/server.ts");
const DAY = "2026-03-14";
require.cache[dayPath] = { id: dayPath, filename: dayPath, loaded: true, exports: { getDeviceDay: async () => DAY } } as unknown as NodeJS.Module;

// revalidatePath needs a Next request context, so stub it as a no-op here.
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => undefined } } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "budget-actions-user-data-"));
const actions = require("./actions") as typeof import("./actions");
const store = require("./lib/store") as typeof import("./lib/store");
const activity = require("../activity-log/lib/store") as typeof import("../activity-log/lib/store");
const { BUDGET_LIMITS } = require("./lib/budget") as typeof import("./lib/budget");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[dayPath];
});

const pay = { kind: "in", label: "Pay", amount: 2000 } as const;
const rent = { kind: "out", label: "Rent", amount: 900 } as const;
const creditKey = (month: string) => `money-budget:${month}`;
const creditsOf = async (username: string) => (await activity.readActivity(username)).map((entry) => entry.key);

test("saving a month stores the lines for the signed-in owner only", async () => {
  currentUser = "amy";
  const result = await actions.saveMonthAction("2026-07", [pay, rent]);
  assert.deepEqual(result, { ok: true, data: null });
  assert.deepEqual(await store.readBudget("amy"), { "2026-07": [pay, rent] });
  assert.deepEqual(await store.readBudget("bea"), {}, "another user's budget stays empty");
});

test("saving a non-empty month records one monthly check credit, and saving again does not duplicate it", async () => {
  currentUser = "amy";
  await actions.saveMonthAction("2026-07", [pay, rent]);
  await actions.saveMonthAction("2026-07", [pay]);
  const keys = await creditsOf("amy");
  assert.equal(keys.filter((key) => key === creditKey("2026-07")).length, 1);
  assert.deepEqual(await store.readBudget("amy"), { "2026-07": [pay] });
});

test("emptying a month removes its earlier credit", async () => {
  currentUser = "amy";
  await actions.saveMonthAction("2026-08", [pay]);
  assert.ok((await creditsOf("amy")).includes(creditKey("2026-08")));
  const result = await actions.saveMonthAction("2026-08", []);
  assert.equal(result.ok, true);
  assert.ok(!(await creditsOf("amy")).includes(creditKey("2026-08")));
});

test("invalid months are rejected and nothing is written", async () => {
  currentUser = "cara";
  const cases = ["2026-7", "2026-13", "2026-00", "", "../2026-07", "July 2026"];
  for (const month of cases) {
    const result = await actions.saveMonthAction(month, [pay]);
    assert.equal(result.ok, false, `month ${JSON.stringify(month)}`);
    assert.equal(result.ok === false && result.error, "Pick a month.", `month ${JSON.stringify(month)}`);
  }
  assert.deepEqual(await store.readBudget("cara"), {});
});

test("invalid lines are rejected with the first clear message and nothing is written", async () => {
  currentUser = "dan";
  const cases: [string, unknown, string][] = [
    ["blank name", [{ kind: "out", label: "   ", amount: 5 }], "Give every line a name."],
    ["negative amount", [{ kind: "out", label: "Fine", amount: -1 }], "Amounts cannot be negative."],
    ["amount too large", [{ kind: "out", label: "Huge", amount: BUDGET_LIMITS.amount + 1 }], "That amount is too big."],
    ["unknown kind", [{ kind: "save", label: "Pot", amount: 5 }], "Invalid"],
    ["not a list", "Rent 900", "Invalid"],
    ["too many lines", Array.from({ length: BUDGET_LIMITS.lines + 1 }, () => rent), "Too big"],
  ];
  for (const [name, lines, expected] of cases) {
    const result = await actions.saveMonthAction("2026-07", lines);
    assert.equal(result.ok, false, name);
    assert.ok(result.ok === false && result.error.includes(expected), `${name}: ${JSON.stringify(result)}`);
  }
  assert.deepEqual(await store.readBudget("dan"), {});
  assert.deepEqual(await creditsOf("dan"), []);
});

test("a 37th month is refused, but an existing month can still be updated", async () => {
  currentUser = "eve";
  for (let index = 0; index < BUDGET_LIMITS.months; index += 1) {
    const month = `${2000 + Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
    await store.updateBudget("eve", (budget) => ({ ...budget, [month]: [pay] }));
  }
  const full = await actions.saveMonthAction("2030-01", [rent]);
  assert.equal(full.ok, false);
  assert.equal(full.ok === false && full.error, `You can keep ${BUDGET_LIMITS.months} months. Delete an old one first.`);
  assert.equal(Object.keys(await store.readBudget("eve")).length, BUDGET_LIMITS.months);

  const update = await actions.saveMonthAction("2000-01", [rent]);
  assert.equal(update.ok, true);
  assert.deepEqual((await store.readBudget("eve"))["2000-01"], [rent]);
});

test("deleting a month removes only that month for the owner and its credit", async () => {
  currentUser = "fay";
  await actions.saveMonthAction("2026-07", [pay]);
  await actions.saveMonthAction("2026-08", [rent]);
  const result = await actions.deleteMonthAction("2026-07");
  assert.deepEqual(result, { ok: true, data: null });
  assert.deepEqual(await store.readBudget("fay"), { "2026-08": [rent] });
  const keys = await creditsOf("fay");
  assert.ok(!keys.includes(creditKey("2026-07")));
});

test("a user cannot delete another user's month", async () => {
  currentUser = "gus";
  await actions.saveMonthAction("2026-07", [pay]);
  currentUser = "hal";
  await actions.deleteMonthAction("2026-07");
  currentUser = "gus";
  assert.deepEqual(await store.readBudget("gus"), { "2026-07": [pay] });
});

test("an invalid month on delete is refused", async () => {
  currentUser = "ivy";
  const result = await actions.deleteMonthAction("2026-7");
  assert.deepEqual(result, { ok: false, error: "That month was not found." });
});

test("a signed-out request is refused and writes nothing", async () => {
  currentUser = null;
  await assert.rejects(actions.saveMonthAction("2026-07", [pay]), /Not signed in/);
  await assert.rejects(actions.deleteMonthAction("2026-07"), /Not signed in/);
  currentUser = "amy";
});
