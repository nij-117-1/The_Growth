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

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "daily-task-user-data-"));
const actions = require("./actions") as typeof import("./actions");
const masterStore = require("../../master-subject/lib/store") as typeof import("../../master-subject/lib/store");
const practiceStore = require("../practice-log/lib/store") as typeof import("../practice-log/lib/store");

after(() => {
  delete require.cache[guardPath];
});

const form = { level: "beginner" as const, minutes: 10, focus: "", have: "", custom: "" };
const noPain = { level: "none" as const, where: "" };

type Kind = "physical" | "mixed" | "creative" | "knowledge";

/** Replaces one fake user's master subjects through the real store. */
async function seed(username: string, subjects: { id: string; name: string; kind: Kind; goal?: string }[], activeId: string | null) {
  await masterStore.updateMasterSubjectFile(username, (file) => {
    file.subjects = subjects.map((s, i) => ({
      id: s.id,
      name: s.name,
      description: "",
      kind: s.kind,
      profile: s.goal ? { goal: s.goal, level: "beginner" } : { level: "beginner" },
      createdAt: `2026-01-0${i + 1}T00:00:00.000Z`,
      updatedAt: "2026-01-01T00:00:00.000Z",
    }));
    file.activeId = activeId;
  });
}

const scopeOf = (id: string) => ({ activeId: id, legacyId: id });

test("no active subject: the page loads empty and every change asks to choose one", async () => {
  currentUser = "dev";
  const loaded = await actions.loadTaskAction();
  assert.equal(loaded.ok, true);
  if (!loaded.ok) return;
  assert.equal(loaded.data.subject, null);
  assert.deepEqual(loaded.data.history, []);
  assert.equal(loaded.data.offer, null);

  const made = await actions.makeChoicesAction(form, noPain, null);
  assert.deepEqual(made, { ok: false, error: "Choose a master subject first from the Learn page." });
});

test("knowledge subject with no pain: AI unavailable gives the three fixed choices, one per kind", async () => {
  currentUser = "amy";
  await seed("amy", [{ id: "chess", name: "Chess", kind: "knowledge" }], "chess");
  const made = await actions.makeChoicesAction(form, noPain, null);
  assert.equal(made.ok, true);
  if (!made.ok) return;
  assert.equal(made.data.offer?.source, "basic");
  assert.deepEqual(made.data.offer?.options.map((o) => o.kind), ["review", "next", "light"]);
  assert.equal(made.data.subject?.name, "Chess");
});

test("owner scope: another user never sees or changes amy's task", async () => {
  currentUser = "amy";
  await actions.makeChoicesAction(form, noPain, null);
  const chosen = await actions.chooseTaskAction("basic-next", noPain);
  assert.equal(chosen.ok, true);
  if (!chosen.ok) return;
  const taskId = chosen.data.history[0]!.id;
  assert.equal(chosen.data.history.length, 1);

  await seed("ben", [{ id: "guitar", name: "Guitar", kind: "creative" }], "guitar");
  currentUser = "ben";
  const bens = await actions.loadTaskAction();
  assert.equal(bens.ok, true);
  if (!bens.ok) return;
  assert.deepEqual(bens.data.history, []);
  assert.equal(bens.data.offer, null);

  const stolen = await actions.finishTaskAction({ taskId, status: "skipped", feel: null, note: "" });
  assert.deepEqual(stolen, { ok: false, error: "That task is no longer there. Reload the page." });

  currentUser = "amy";
  const amys = await actions.loadTaskAction();
  assert.equal(amys.ok, true);
  if (!amys.ok) return;
  assert.equal(amys.data.history[0]!.status, "open");
});

test("a task saved under one subject is not listed under another", async () => {
  currentUser = "amy";
  await seed("amy", [{ id: "chess", name: "Chess", kind: "knowledge" }, { id: "karate", name: "Karate", kind: "physical", goal: "stance" }], "karate");
  const karate = await actions.loadTaskAction();
  assert.equal(karate.ok, true);
  if (!karate.ok) return;
  assert.deepEqual(karate.data.history, []);
});

test("sharp pain and red-flag symptoms stop today's task, with plain messages", async () => {
  currentUser = "cara";
  await seed("cara", [{ id: "karate", name: "Karate", kind: "physical", goal: "stance" }], "karate");

  const sharp = await actions.makeChoicesAction(form, { level: "sharp", where: "" }, null);
  assert.deepEqual(sharp, {
    ok: false,
    error: "No task today. Sharp pain means rest. If it persists or gets worse, see a doctor.",
  });

  const chest = await actions.makeChoicesAction(form, { level: "mild", where: "my chest" }, null);
  assert.equal(chest.ok, false);
  if (chest.ok) return;
  assert.match(chest.error, /^Stop: no training today\./);

  const unknown = await actions.makeChoicesAction(form, { level: "a bit" as never, where: "" }, null);
  assert.deepEqual(unknown, { ok: false, error: "Say whether you have any pain today." });

  const after2 = await actions.loadTaskAction();
  assert.equal(after2.ok, true);
  if (!after2.ok) return;
  assert.equal(after2.data.offer, null);
});

test("reporting sharp pain withdraws today's unfinished task", async () => {
  currentUser = "cara";
  await actions.makeChoicesAction(form, noPain, null);
  const chosen = await actions.chooseTaskAction("basic-review", noPain);
  assert.equal(chosen.ok, true);
  if (!chosen.ok) return;
  assert.equal(chosen.data.history.filter((t) => t.status === "open").length, 1);

  const sharp = await actions.makeChoicesAction(form, { level: "sharp", where: "" }, null);
  assert.equal(sharp.ok, false);
  const reloaded = await actions.loadTaskAction();
  assert.equal(reloaded.ok, true);
  if (!reloaded.ok) return;
  assert.equal(reloaded.data.history.filter((t) => t.status === "open").length, 0);
});

test("mild pain on a physical subject offers only the no-movement choice", async () => {
  currentUser = "cara";
  const made = await actions.makeChoicesAction(form, { level: "mild", where: "knee" }, null);
  assert.equal(made.ok, true);
  if (!made.ok) return;
  assert.deepEqual(made.data.offer?.options.map((o) => o.kind), ["light"]);
  assert.equal(made.data.offer?.source, "basic");
});

test("invalid form is refused and nothing is saved", async () => {
  currentUser = "cara";
  const bad = await actions.makeChoicesAction({ ...form, minutes: 7 }, noPain, null);
  assert.deepEqual(bad, { ok: false, error: "Choose your level and time." });
});

test("choosing an option that is not in today's offer says the choices expired", async () => {
  currentUser = "amy";
  await seed("amy", [{ id: "chess", name: "Chess", kind: "knowledge" }], "chess");
  await actions.makeChoicesAction(form, noPain, null);
  const wrong = await actions.chooseTaskAction("no-such-option", noPain);
  assert.deepEqual(wrong, { ok: false, error: "Those choices have expired. Get new ones." });
});

test("water subject gets fixed dry-land choices, and a task cannot be adjusted", async () => {
  currentUser = "eli";
  await seed("eli", [{ id: "swim", name: "Swimming", kind: "physical", goal: "swim 25 metres" }], "swim");
  const made = await actions.makeChoicesAction(form, noPain, null);
  assert.equal(made.ok, true);
  if (!made.ok) return;
  assert.equal(made.data.offer?.source, "fixed");
  assert.equal(made.data.offer?.options.length, 3);
  assert.ok(made.data.offer?.options.every((o) => o.id.startsWith("fixed-")));

  const chosen = await actions.chooseTaskAction("fixed-0", noPain);
  assert.equal(chosen.ok, true);
  if (!chosen.ok) return;
  const taskId = chosen.data.history[0]!.id;
  const adjusted = await actions.makeChoicesAction(form, noPain, { taskId, direction: "harder" });
  assert.deepEqual(adjusted, {
    ok: false,
    error: "This skill has fixed dry-land tasks only. Practical steps need an instructor.",
  });
});

test("adjusting with an unknown task or direction says the task is gone", async () => {
  currentUser = "amy";
  await seed("amy", [{ id: "chess", name: "Chess", kind: "knowledge" }], "chess");
  await actions.makeChoicesAction(form, noPain, null);
  const chosen = await actions.chooseTaskAction("basic-next", noPain);
  assert.equal(chosen.ok, true);
  if (!chosen.ok) return;
  const taskId = chosen.data.history[0]!.id;
  const gone = { ok: false, error: "That task is no longer there. Reload the page." };
  assert.deepEqual(await actions.makeChoicesAction(form, noPain, { taskId: "missing", direction: "harder" }), gone);
  assert.deepEqual(await actions.makeChoicesAction(form, noPain, { taskId, direction: "sideways" as never }), gone);
});

test("adjusting while the AI is unavailable is refused, and the task is kept", async () => {
  currentUser = "amy";
  const made = await actions.makeChoicesAction(form, noPain, null);
  assert.equal(made.ok, true);
  const chosen = await actions.chooseTaskAction("basic-next", noPain);
  assert.equal(chosen.ok, true);
  if (!chosen.ok) return;
  const taskId = chosen.data.history[0]!.id;
  const adjusted = await actions.makeChoicesAction(form, noPain, { taskId, direction: "harder" });
  assert.deepEqual(adjusted, {
    ok: false,
    error: "The AI is not available, so this task cannot be changed. You can still repeat it.",
  });
  const reloaded = await actions.loadTaskAction();
  assert.equal(reloaded.ok, true);
  if (!reloaded.ok) return;
  assert.equal(reloaded.data.history.length, 1);
});

test("finishing a done task needs a feel; done writes one practice entry, skipped writes none", async () => {
  currentUser = "amy";
  await actions.makeChoicesAction(form, noPain, null);
  const chosen = await actions.chooseTaskAction("basic-review", noPain);
  assert.equal(chosen.ok, true);
  if (!chosen.ok) return;
  const taskId = chosen.data.history[0]!.id;

  const noFeel = await actions.finishTaskAction({ taskId, status: "done", feel: null, note: "" });
  assert.deepEqual(noFeel, { ok: false, error: "Say how it felt: easy, right or hard." });

  const done = await actions.finishTaskAction({ taskId, status: "done", feel: "right", note: "  Slow reps  " });
  assert.equal(done.ok, true);
  if (!done.ok) return;
  const task = done.data.history.find((t) => t.id === taskId)!;
  assert.equal(task.status, "done");
  assert.equal(task.feel, "right");
  assert.equal(task.note, "Slow reps");

  const again = await actions.finishTaskAction({ taskId, status: "done", feel: "hard", note: "" });
  assert.equal(again.ok, true);
  const sessions = await practiceStore.readSessions("amy", scopeOf("chess"));
  const entries = sessions.filter((s) => s.id === `daily-${taskId}`);
  assert.equal(entries.length, 1, "a double tap must not add a second entry");
  assert.equal(entries[0]!.effort, 5);
  assert.match(entries[0]!.notes, /Task felt right\./);

  await actions.makeChoicesAction(form, noPain, null);
  const second = await actions.chooseTaskAction("basic-next", noPain);
  assert.equal(second.ok, true);
  if (!second.ok) return;
  const skippedId = second.data.history[0]!.id;
  const skipped = await actions.finishTaskAction({ taskId: skippedId, status: "skipped", feel: null, note: "" });
  assert.equal(skipped.ok, true);
  const afterSkip = await practiceStore.readSessions("amy", scopeOf("chess"));
  assert.equal(afterSkip.length, sessions.length, "skipping must not log practice");
});

test("repeating a task starts a new open task with the same content", async () => {
  currentUser = "amy";
  const repeated = await actions.repeatTaskAction("nope", noPain);
  assert.deepEqual(repeated, { ok: false, error: "That task is no longer there. Reload the page." });

  const loaded = await actions.loadTaskAction();
  assert.equal(loaded.ok, true);
  if (!loaded.ok) return;
  const done = loaded.data.history.find((t) => t.status === "done")!;
  const again = await actions.repeatTaskAction(done.id, noPain);
  assert.equal(again.ok, true);
  if (!again.ok) return;
  const fresh = again.data.history[0]!;
  assert.notEqual(fresh.id, done.id);
  assert.equal(fresh.title, done.title);
  assert.equal(fresh.status, "open");
});
