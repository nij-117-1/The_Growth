import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

// The owner must come from the signed-in identity only. Stub the guard, then run the real actions and stores.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;
// revalidatePath needs a Next request store, which a plain test run does not have. Make it a no-op.
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => {} } } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "memory-user-data-"));
const actions = require("./actions") as typeof import("./actions");
const palaceStore = require("./lib/store") as typeof import("./lib/store");
const practiceStore = require("../practice/lib/store") as typeof import("../practice/lib/store");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[cachePath];
});

const flat = { id: null, name: "My flat", places: ["Front door", "Sofa", "Bed"] };

test("a finished round is logged for its owner only", async () => {
  currentUser = "amy";
  const saved = await actions.recordRoundAction({ activity: "words", correct: 6, total: 8, ms: 1200 });
  assert.deepEqual(saved, { ok: true });
  const amy = await practiceStore.readPracticeLog("amy");
  assert.equal(amy.length, 1);
  assert.equal(amy[0].kind, "memory");
  assert.equal(amy[0].activity, "words");
  assert.deepEqual([amy[0].correct, amy[0].total], [6, 8]);
  assert.deepEqual(await practiceStore.readPracticeLog("ben"), []);
});

test("invalid rounds are refused and nothing is logged", async () => {
  currentUser = "cara";
  const bad: Array<[string, unknown]> = [
    ["more correct than total", { activity: "words", correct: 9, total: 8, ms: 1 }],
    ["zero total", { activity: "words", correct: 0, total: 0, ms: 1 }],
    ["unknown activity", { activity: "crosswords", correct: 1, total: 2, ms: 1 }],
    ["negative time", { activity: "numbers", correct: 1, total: 2, ms: -5 }],
    ["fractional count", { activity: "numbers", correct: 1.5, total: 2, ms: 1 }],
  ];
  for (const [label, input] of bad) {
    const result = await actions.recordRoundAction(input as Parameters<typeof actions.recordRoundAction>[0]);
    assert.deepEqual(result, { ok: false }, label);
  }
  assert.deepEqual(await practiceStore.readPracticeLog("cara"), []);
});

test("palaces are saved for the owner and listed back", async () => {
  currentUser = "amy";
  const result = await actions.savePalaceAction(flat);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.palaces.length, 1);
  assert.equal(result.palaces[0].name, "My flat");
  assert.deepEqual(result.palaces[0].places, ["Front door", "Sofa", "Bed"]);
  assert.equal((await palaceStore.readPalaces("amy")).length, 1);
});

test("another user does not see or change amy's palaces", async () => {
  currentUser = "ben";
  const own = await actions.savePalaceAction({ ...flat, name: "Ben's flat" });
  assert.equal(own.ok, true);
  if (!own.ok) return;
  assert.deepEqual(own.palaces.map((p) => p.name), ["Ben's flat"]);

  const amyId = (await palaceStore.readPalaces("amy"))[0].id;

  // Ben tries to edit amy's palace by id: refused, and amy's copy is untouched.
  const edited = await actions.savePalaceAction({ id: amyId, name: "Hijacked", places: ["a", "b", "c"] });
  assert.equal(edited.ok, false);
  if (edited.ok) return;
  assert.equal(edited.error, "That palace no longer exists. Reload the page.");

  // Ben tries to delete amy's palace by id: nothing of amy's is removed.
  const removed = await actions.deletePalaceAction(amyId);
  assert.equal(removed.ok, true);
  if (!removed.ok) return;
  assert.deepEqual(removed.palaces.map((p) => p.name), ["Ben's flat"]);

  const amy = await palaceStore.readPalaces("amy");
  assert.deepEqual(amy.map((p) => p.name), ["My flat"]);
});

test("an existing palace can be edited by its owner, keeping its id", async () => {
  currentUser = "amy";
  const [before] = await palaceStore.readPalaces("amy");
  const result = await actions.savePalaceAction({ id: before.id, name: "Flat two", places: ["Kettle", "Bath", "Window"] });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.palaces, [{ id: before.id, name: "Flat two", places: ["Kettle", "Bath", "Window"] }]);
});

test("invalid palaces are refused with a plain message and nothing is saved", async () => {
  currentUser = "dan";
  const cases: Array<[string, unknown, string]> = [
    ["blank name", { id: null, name: "   ", places: ["a", "b", "c"] }, "Give your palace a name."],
    ["too few places", { id: null, name: "Short", places: ["a", "b"] }, "Add at least 3 places, one per line."],
    // The server schema caps places at 20 before the rules run, so the plain fallback message is returned.
    ["too many places", { id: null, name: "Long", places: Array.from({ length: 21 }, (_, i) => `p${i}`) }, "Check the name and places, then try again."],
    // Over-long text is caught by the server schema first, so the plain fallback message is returned.
    ["place too long", { id: null, name: "Wide", places: ["a", "b", "x".repeat(61)] }, "Check the name and places, then try again."],
    ["places not a list", { id: null, name: "Odd", places: "a,b,c" }, "Check the name and places, then try again."],
    ["id too long", { id: "x".repeat(65), name: "Id", places: ["a", "b", "c"] }, "Check the name and places, then try again."],
  ];
  for (const [label, input, message] of cases) {
    const result = await actions.savePalaceAction(input as Parameters<typeof actions.savePalaceAction>[0]);
    assert.deepEqual(result, { ok: false, error: message }, label);
  }
  assert.deepEqual(await palaceStore.readPalaces("dan"), []);
});

test("a deletion of a palace the user does not have leaves the list as it was", async () => {
  currentUser = "eve";
  await actions.savePalaceAction({ ...flat, name: "Eve's flat" });
  const removed = await actions.deletePalaceAction("no-such-id");
  assert.equal(removed.ok, true);
  if (!removed.ok) return;
  assert.deepEqual(removed.palaces.map((p) => p.name), ["Eve's flat"]);
});

test("a user can keep up to 20 palaces and the 21st is refused", async () => {
  currentUser = "fay";
  for (let i = 0; i < 20; i++) {
    const result = await actions.savePalaceAction({ id: null, name: `Room ${i}`, places: ["a", "b", "c"] });
    assert.equal(result.ok, true, `palace ${i + 1}`);
  }
  const extra = await actions.savePalaceAction({ id: null, name: "Room 20", places: ["a", "b", "c"] });
  assert.deepEqual(extra, { ok: false, error: "You can keep up to 20 palaces. Delete one first." });
  assert.equal((await palaceStore.readPalaces("fay")).length, 20);
});

/** The palaces from a result that must have succeeded. */
const palacesOf = (result: Awaited<ReturnType<typeof actions.savePalaceAction>>) => (result.ok ? result.palaces : []);

test("a palace walk is kept on that palace for its owner, survives a rename, and is cleared by a changed route", async () => {
  currentUser = "cara";
  const made = await actions.savePalaceAction({ ...flat, name: "Cara's flat" });
  const id = palacesOf(made)[0].id;

  const kept = await actions.recordPalaceResultAction({ id, correct: 2, total: 3 });
  assert.equal(kept.ok, true);
  assert.deepEqual(palacesOf(kept)[0].last, { correct: 2, total: 3 });

  const renamed = await actions.savePalaceAction({ id, name: "Cara's old flat", places: flat.places });
  assert.deepEqual(palacesOf(renamed)[0].last, { correct: 2, total: 3 });

  const moved = await actions.savePalaceAction({ id, name: "Cara's old flat", places: [...flat.places, "Bath"] });
  assert.equal("last" in palacesOf(moved)[0], false);

  const refused = await actions.recordPalaceResultAction({ id, correct: 4, total: 3 });
  assert.equal(refused.ok, false);

  currentUser = "ben";
  await actions.recordPalaceResultAction({ id, correct: 0, total: 3 });
  const cara = await palaceStore.readPalaces("cara");
  assert.equal(cara[0].last, undefined);
});
