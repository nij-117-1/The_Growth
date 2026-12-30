import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

// The owner must come from the signed-in identity only. Stub the guard and the device day, then run the real action.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

const dayPath = path.join(process.cwd(), "src/features/device-day/server.ts");
const DAY = "2026-03-14";
const dayStub = { getDeviceDay: async () => DAY };
require.cache[dayPath] = { id: dayPath, filename: dayPath, loaded: true, exports: dayStub } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "money-practice-user-data-"));
const actions = require("./actions") as typeof import("./actions");
const activity = require("../activity-log/lib/store") as typeof import("../activity-log/lib/store");
const { TURNS } = require("./lib/practice") as typeof import("./lib/practice");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[dayPath];
});

const KEY = `money-practice:${DAY}`;
const keysOf = async (username: string) => (await activity.readActivity(username)).map((entry) => entry.key);
const CAREFUL = TURNS.map(() => 0);

test("a finished practice month is recorded once for the owner's day", async () => {
  currentUser = "amy";
  await actions.finishPracticeAction(CAREFUL);
  assert.ok((await keysOf("amy")).includes(KEY));
  assert.equal((await keysOf("amy")).filter((key) => key === KEY).length, 1);
});

test("a second finish on the same day does not duplicate the entry", async () => {
  currentUser = "amy";
  await actions.finishPracticeAction(CAREFUL);
  assert.equal((await keysOf("amy")).filter((key) => key === KEY).length, 1);
});

test("the credit is kept to the signed-in user, not another user", async () => {
  currentUser = "bea";
  assert.ok(!(await keysOf("bea")).includes(KEY), "bea has no credit before playing");
  await actions.finishPracticeAction(CAREFUL);
  assert.ok((await keysOf("bea")).includes(KEY));
  currentUser = "amy";
  const amyEntry = (await activity.readActivity("amy")).find((entry) => entry.key === KEY);
  assert.equal(amyEntry?.label, "Practice money month");
});

test("invalid picks are not recorded", async () => {
  const cases: [string, unknown][] = [
    ["too few picks", CAREFUL.slice(1)],
    ["too many picks", [...CAREFUL, 0]],
    ["choice index out of range", [9, 0, 0, 0, 0]],
    ["negative choice", [-1, 0, 0, 0, 0]],
    ["fractional choice", [0.5, 0, 0, 0, 0]],
    ["not a list", "0,0,0,0,0"],
  ];
  for (const [name, picks] of cases) {
    currentUser = "cara";
    const result = await actions.finishPracticeAction(picks as number[]);
    assert.equal(result.ok, false, name);
    assert.deepEqual(await keysOf("cara"), [], name);
  }
});
