import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

// The owner must come from the signed-in identity only. Stub the guard, then run the real actions.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;
// Cache revalidation needs a running Next request; it is not what these tests check.
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => undefined } } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "feel-actions-"));
const checkInActions = require("./checkin") as typeof import("./checkin");
const innerActions = require("./inner") as typeof import("./inner");
const checkInStore = require("../lib/store") as typeof import("../lib/store");
const innerStore = require("../lib/inner-store") as typeof import("../lib/inner-store");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[cachePath];
});

const checkIn = { family: "sad", feeling: "Lonely", intensity: 3, trigger: "Quiet weekend", need: "Connection" } as const;

test("a check-in is saved for its owner only", async () => {
  currentUser = "amy";
  const saved = await checkInActions.saveCheckInAction(checkIn);
  assert.equal(saved.ok, true);
  assert.equal((await checkInStore.readCheckIns("amy")).length, 1);
  assert.equal((await checkInStore.readCheckIns("ben")).length, 0);
});

test("an invalid check-in is refused and nothing is written", async () => {
  currentUser = "ben";
  const result = await checkInActions.saveCheckInAction({ ...checkIn, feeling: "Proud" });
  assert.deepEqual(result, { ok: false, error: "Pick a feeling and how strong it is." });
  assert.equal((await checkInStore.readCheckIns("ben")).length, 0);
});

test("deleting another user's check-in id leaves the owner's data alone", async () => {
  currentUser = "amy";
  const [mine] = await checkInStore.readCheckIns("amy");
  currentUser = "ben";
  assert.equal((await checkInActions.deleteCheckInAction(mine.id)).ok, true);
  assert.equal((await checkInStore.readCheckIns("amy")).length, 1);
});

test("deleting one check-in removes only that one", async () => {
  currentUser = "amy";
  await checkInActions.saveCheckInAction({ ...checkIn, feeling: "Hurt" });
  const list = await checkInStore.readCheckIns("amy");
  assert.equal(list.length, 2);
  await checkInActions.deleteCheckInAction(list[0].id);
  assert.deepEqual((await checkInStore.readCheckIns("amy")).map((c) => c.id), [list[1].id]);
  await checkInActions.deleteCheckInAction(null);
  assert.deepEqual(await checkInStore.readCheckIns("amy"), []);
});

test("a calm moment is saved for its owner and an invalid one is refused", async () => {
  currentUser = "cara";
  const moment = { family: "angry", action: "wait", change: "better", before: 5, after: 2 } as const;
  assert.equal((await innerActions.saveMomentAction(moment)).ok, true);
  assert.equal((await innerStore.readInner("cara")).moments.length, 1);
  assert.equal((await innerStore.readInner("dan")).moments.length, 0);
  const bad = await innerActions.saveMomentAction({ ...moment, action: "shout" as "wait" });
  assert.equal(bad.ok, false);
  assert.equal((await innerStore.readInner("cara")).moments.length, 1);
});

test("a second self-rating in the same month replaces the first", async () => {
  currentUser = "eve";
  const scores = [3, 3, 3, 3, 3];
  assert.equal((await innerActions.saveRatingAction({ scores })).ok, true);
  assert.equal((await innerActions.saveRatingAction({ scores: [5, 5, 5, 5, 5] })).ok, true);
  const ratings = (await innerStore.readInner("eve")).ratings;
  assert.equal(ratings.length, 1);
  assert.deepEqual(ratings[0].scores, [5, 5, 5, 5, 5]);
});

test("a rating with the wrong number of scores is refused", async () => {
  currentUser = "eve";
  const result = await innerActions.saveRatingAction({ scores: [1, 2] });
  assert.equal(result.ok, false);
});

test("a bounce-back starts untried and can be tried by its owner only", async () => {
  currentUser = "fay";
  const saved = await innerActions.saveBounceAction({ happened: "Missed the bus", mine: "Left late", notMine: "Traffic", next: "Set an alarm" });
  assert.equal(saved.ok, true);
  const id = saved.ok ? saved.data.id : "";
  assert.equal((await innerStore.readInner("fay")).bounces[0].triedAt, null);

  currentUser = "gus";
  const stolen = await innerActions.tryBounceAction(id, "I tried");
  assert.deepEqual(stolen, { ok: false, error: "That entry no longer exists." });
  assert.equal((await innerStore.readInner("fay")).bounces[0].triedAt, null);

  currentUser = "fay";
  const tried = await innerActions.tryBounceAction(id, "  Set the alarm  ");
  assert.equal(tried.ok, true);
  const kept = (await innerStore.readInner("fay")).bounces[0];
  assert.equal(kept.result, "Set the alarm");
  assert.notEqual(kept.triedAt, null);
});

test("a try with an over-long result is refused", async () => {
  currentUser = "fay";
  const id = (await innerStore.readInner("fay")).bounces[0].id;
  const result = await innerActions.tryBounceAction(id, "x".repeat(1001));
  assert.deepEqual(result, { ok: false, error: "Keep it under 1000 characters." });
});

test("deleting an unknown kind is refused, and clearing one kind keeps the others", async () => {
  currentUser = "hal";
  await innerActions.saveNoteAction({ text: "Noticed the sun" });
  await innerActions.saveRatingAction({ scores: [4, 4, 4, 4, 4] });
  assert.equal((await innerActions.deleteInnerAction("secrets" as "notes", null)).ok, false);
  assert.equal((await innerActions.deleteInnerAction("notes", null)).ok, true);
  const data = await innerStore.readInner("hal");
  assert.deepEqual(data.notes, []);
  assert.equal(data.ratings.length, 1);
});
