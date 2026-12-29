import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { findExercise } from "../catalog";

// The owner must come from the signed-in identity only. Stub the guard, then run the real actions.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "journal-user-data-"));
const actions = require("../actions") as typeof import("../actions");

after(() => {
  delete require.cache[guardPath];
});

const journal = findExercise("create-journal")!;

test("the journal route id resolves to a private, either-input exercise", () => {
  assert.ok(journal, "create-journal must be in the catalog");
  assert.equal(journal.app, "create");
  assert.equal(journal.private, true);
  assert.equal(journal.input, "either");
  assert.equal(journal.usesField, undefined);
  assert.equal(journal.askStuck, undefined);
});

test("the journal has enough distinct starters and each one is a real prompt", () => {
  assert.ok(journal.starters.length >= 5);
  assert.equal(new Set(journal.starters).size, journal.starters.length);
  for (const starter of journal.starters) {
    assert.ok(starter.trim().length > 0);
    assert.ok(starter.length <= 2000, "starter must fit the prompt limit");
  }
});

test("saving a journal note with no AI keeps it for its owner", async () => {
  currentUser = "amy";
  const saved = await actions.saveAttemptAction({
    exerciseId: "create-journal",
    field: "",
    prompt: journal.starters[0],
    response: "I noticed the bus driver waved. It gives me the idea to make a thank-you card game.",
  });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.app, "create");
  assert.equal(saved.data.feedback, null);

  const list = await actions.listAttemptsAction("create-journal");
  assert.equal(list.ok, true);
  if (!list.ok) return;
  assert.ok(list.data.some((item) => item.id === saved.data.id));
});

test("a blank or whitespace-only note is refused and nothing is saved", async () => {
  currentUser = "amy";
  const before = await actions.listAttemptsAction("create-journal");
  if (!before.ok) throw new Error("setup failed");
  for (const response of ["", "   \n\t  "]) {
    const result = await actions.saveAttemptAction({ exerciseId: "create-journal", field: "", prompt: journal.starters[1], response });
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.error, "Write something first.");
  }
  const later = await actions.listAttemptsAction("create-journal");
  assert.ok(later.ok);
  if (!later.ok) return;
  assert.equal(later.data.length, before.data.length);
});

test("a note for an unknown exercise is refused", async () => {
  currentUser = "amy";
  const result = await actions.saveAttemptAction({ exerciseId: "create-no-such-thing", field: "", prompt: "x", response: "A real note." });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.error, "Unknown exercise.");
});

test("another user's journal notes are not listed and cannot be deleted", async () => {
  currentUser = "amy";
  const mine = await actions.saveAttemptAction({ exerciseId: "create-journal", field: "", prompt: journal.starters[2], response: "Amy's private note." });
  if (!mine.ok) throw new Error("setup failed");

  currentUser = "ben";
  const bens = await actions.listAttemptsAction("create-journal");
  assert.ok(bens.ok);
  if (!bens.ok) return;
  assert.ok(!bens.data.some((item) => item.response === "Amy's private note."), "ben must not see amy's note");

  const removed = await actions.deleteAttemptAction(mine.data.id);
  assert.equal(removed.ok, true);

  currentUser = "amy";
  const still = await actions.listAttemptsAction("create-journal");
  assert.ok(still.ok);
  if (!still.ok) return;
  assert.ok(still.data.some((item) => item.id === mine.data.id), "amy's note must survive ben's delete");
});

test("deleting your own note removes it from the list", async () => {
  currentUser = "amy";
  const note = await actions.saveAttemptAction({ exerciseId: "create-journal", field: "", prompt: journal.starters[3], response: "A short-lived note." });
  if (!note.ok) throw new Error("setup failed");
  const removed = await actions.deleteAttemptAction(note.data.id);
  assert.equal(removed.ok, true);
  const list = await actions.listAttemptsAction("create-journal");
  assert.ok(list.ok);
  if (!list.ok) return;
  assert.ok(!list.data.some((item) => item.id === note.data.id));
});
