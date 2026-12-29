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

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "story-user-data-"));
const actions = require("./actions") as typeof import("./actions");

const story = { title: "Flood", scene: "The river rose.", problem: "Stock was lost.", turn: "We moved it up.", point: "Plan for water." };

after(() => {
  delete require.cache[guardPath];
});

test("a saved story is listed for its owner", async () => {
  currentUser = "amy";
  const result = await actions.saveStoryAction(null, story);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.length, 1);
  assert.equal(result.data[0].title, "Flood");
  assert.deepEqual(result.data[0].told, []);
});

test("another user does not see or change amy's stories", async () => {
  currentUser = "ben";
  const seen = await actions.saveStoryAction(null, { ...story, title: "Ben's own" });
  assert.equal(seen.ok, true);
  if (!seen.ok) return;
  assert.deepEqual(seen.data.map((item) => item.title), ["Ben's own"]);

  const amysId = await (async () => {
    currentUser = "amy";
    const list = await actions.saveStoryAction(null, { ...story, title: "Amy two" });
    if (!list.ok) throw new Error("setup failed");
    return list.data.find((item) => item.title === "Flood")!.id;
  })();

  currentUser = "ben";
  const removed = await actions.deleteStoryAction(amysId);
  assert.equal(removed.ok, true);
  if (!removed.ok) return;
  assert.deepEqual(removed.data.map((item) => item.title), ["Ben's own"]);

  currentUser = "amy";
  const amy = await actions.saveStoryAction(null, { ...story, title: "Amy check" });
  assert.equal(amy.ok, true);
  if (!amy.ok) return;
  assert.ok(amy.data.some((item) => item.title === "Flood"), "amy's story must survive ben's delete");
  assert.ok(!amy.data.some((item) => item.title === "Ben's own"));
});

test("an empty title is refused with a plain message", async () => {
  currentUser = "amy";
  const result = await actions.saveStoryAction(null, { ...story, title: "   " });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.error, "Give the story a short name.");
});

test("a bad id is refused and nothing is changed", async () => {
  currentUser = "amy";
  const before = await actions.saveStoryAction(null, { ...story, title: "Before" });
  assert.equal(before.ok, true);
  const result = await actions.deleteStoryAction("");
  assert.equal(result.ok, false);
  const after2 = await actions.saveStoryAction(null, { ...story, title: "After" });
  assert.equal(after2.ok, true);
  if (!after2.ok) return;
  assert.ok(after2.data.some((item) => item.title === "Before"));
});

test("a telling is recorded on the right story, and removing it takes it off again", async () => {
  currentUser = "amy";
  const saved = await actions.saveStoryAction(null, { ...story, title: "Telling" });
  if (!saved.ok) throw new Error("setup failed");
  const target = saved.data.find((item) => item.title === "Telling")!;

  const told = await actions.addToldAction(target.id, "They laughed.");
  assert.equal(told.ok, true);
  if (!told.ok) return;
  const entry = told.data.find((item) => item.id === target.id)!.told[0];
  assert.equal(entry.reaction, "They laughed.");

  const undone = await actions.removeToldAction(target.id, entry.id);
  assert.equal(undone.ok, true);
  if (!undone.ok) return;
  assert.deepEqual(undone.data.find((item) => item.id === target.id)!.told, []);
});
