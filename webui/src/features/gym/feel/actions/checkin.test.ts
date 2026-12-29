import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

// Owner comes from the signed-in identity only. Stub the guard, then run the real actions.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => undefined } } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "feel-checkin-"));
const checkInActions = require("./checkin") as typeof import("./checkin");
const checkInStore = require("../lib/store") as typeof import("../lib/store");
const { MAX_CHECK_INS } = require("../lib/checkins") as typeof import("../lib/checkins");
const { checkInSchema } = require("../types") as typeof import("../types");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[cachePath];
});

const checkIn = { family: "sad", feeling: "Lonely", intensity: 3, trigger: "Quiet weekend", need: "Connection" } as const;

test("delete all (null id) clears only the signed-in user's check-ins", async () => {
  currentUser = "cara";
  await checkInActions.saveCheckInAction(checkIn);
  await checkInActions.saveCheckInAction({ ...checkIn, feeling: "Hurt" });
  currentUser = "dev";
  await checkInActions.saveCheckInAction(checkIn);

  currentUser = "cara";
  const result = await checkInActions.deleteCheckInAction(null);
  assert.equal(result.ok, true);
  assert.equal((await checkInStore.readCheckIns("cara")).length, 0);
  assert.equal((await checkInStore.readCheckIns("dev")).length, 1, "another user's check-ins are untouched");
});

test("delete all on an empty list is a no-op, not an error", async () => {
  currentUser = "empty-user";
  const result = await checkInActions.deleteCheckInAction(null);
  assert.equal(result.ok, true);
  assert.deepEqual(await checkInStore.readCheckIns("empty-user"), []);
});

test("saving keeps the newest first and stops at the stored cap", async () => {
  currentUser = "cap-user";
  await checkInStore.updateCheckIns("cap-user", () =>
    Array.from({ length: MAX_CHECK_INS }, (_, i) => ({
      ...checkIn,
      id: `seed-${i}`,
      createdAt: new Date(Date.UTC(2026, 0, 1) + i * 60_000).toISOString(),
    })),
  );
  const saved = await checkInActions.saveCheckInAction({ ...checkIn, feeling: "Hurt" });
  assert.equal(saved.ok, true);
  const list = await checkInStore.readCheckIns("cap-user");
  assert.equal(list.length, MAX_CHECK_INS, "list stays at the cap");
  assert.equal(list[0].id, saved.ok ? saved.data.id : "", "the new check-in is first");
});

test("text limits: trigger allows 1000 characters and need allows 200, one more is refused", () => {
  const base = { family: "sad", feeling: "Lonely", intensity: 2 };
  assert.equal(checkInSchema.safeParse({ ...base, trigger: "a".repeat(1000), need: "b".repeat(200) }).success, true);
  assert.equal(checkInSchema.safeParse({ ...base, trigger: "a".repeat(1001), need: "" }).success, false);
  assert.equal(checkInSchema.safeParse({ ...base, trigger: "", need: "b".repeat(201) }).success, false);
});

test("whitespace around trigger and need is trimmed before saving", () => {
  const parsed = checkInSchema.safeParse({ ...checkIn, trigger: "  Late bus  ", need: "  Rest \n" });
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.trigger, "Late bus");
    assert.equal(parsed.data.need, "Rest");
  }
});

test("an empty trigger and need are allowed, since both are optional", () => {
  assert.equal(checkInSchema.safeParse({ ...checkIn, trigger: "", need: "" }).success, true);
});
