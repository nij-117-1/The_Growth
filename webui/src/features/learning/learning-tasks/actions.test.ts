/**
 * Tests for the Learning Tasks server actions: owner scoping, the master-subject guard on saves, the
 * add-to-list result, the draft round trip, and input checks that run before any model call.
 *
 * The signed-in user comes from the session cookie, which does not exist outside a request. So the
 * identity module is replaced with a stub before the actions load. Nothing here calls a model: the
 * generate tests only use inputs that fail validation first. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/learning/learning-tasks/actions.test.ts
 */
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { writeUserData } from "@/features/user-data/lib/user-data-store";
import type { GuideTask, LearningTask, TaskFormValues } from "./types";

// Stub only the identity lookup. Everything else in the action chain runs for real.
let signedInAs = "actions-alice";

// Loaded in a before() hook. The identity lookup is replaced on the module's exports, because the
// actions read it as a property at call time.
let actions: typeof import("./actions");
before(async () => {
  const guard = (await import("@/features/identity/lib/auth-guard")) as unknown as { validateIdentity: unknown };
  guard.validateIdentity = async () => ({ username: signedInAs, email: "", groups: [], mustChangePassword: false });
  actions = await import("./actions");
});

const PY = "py-subject";
const RS = "rs-subject";

function subject(id: string, createdAt: string) {
  return { id, name: id, description: "", kind: "knowledge", profile: {}, createdAt, updatedAt: createdAt };
}

/** Writes the learner's subjects and active choice straight into their user data. */
async function setSubjects(username: string, activeId: string | null) {
  await writeUserData(username, "master-subjects", {
    subjects: [subject(PY, "2026-01-01T00:00:00.000Z"), subject(RS, "2026-02-01T00:00:00.000Z")],
    activeId,
    legacyId: PY,
  });
}

function candidate(overrides: Partial<GuideTask> & { title: string }): GuideTask {
  return {
    description: "Done when: it runs.",
    difficulty: "Easy",
    learningOutcomes: [],
    estimatedHours: 1,
    ...overrides,
  };
}

const validForm: TaskFormValues = {
  subject: "FastAPI",
  goal: "Ship an API",
  currentLevel: "Beginner",
  count: 3,
  instructions: "",
};

test("loading the list with no master subject chosen gives an empty list, not an error (empty state)", async () => {
  signedInAs = "actions-nosubject";
  const result = await actions.loadLearningTaskList();
  assert.deepEqual(result, { ok: true, data: [] });
});

test("saving with no active subject is refused and writes nothing", async () => {
  signedInAs = "actions-nosubject-save";
  const result = await actions.saveLearningTaskList([], PY);
  assert.deepEqual(result, { ok: false, error: "Choose a master subject first from the Learn page." });
});

test("a save is refused when the learner has switched subjects since the list was loaded", async () => {
  signedInAs = "actions-stale";
  await setSubjects(signedInAs, RS);
  const stale: LearningTask[] = [{ ...candidate({ title: "Python task" }), id: "p1", done: false, addedAt: "2026-12-01T00:00:00.000Z" }];

  const result = await actions.saveLearningTaskList(stale, PY);
  assert.deepEqual(result, { ok: false, error: "Your master subject changed. Reload the page and try again." });
  const after = await actions.loadLearningTaskList();
  assert.deepEqual(after, { ok: true, data: [] });
});

test("a save under the active subject is stored and loads back for the same user only", async () => {
  signedInAs = "actions-owner";
  await setSubjects(signedInAs, PY);
  const tasks: LearningTask[] = [{ ...candidate({ title: "Write tests" }), id: "t1", done: true, addedAt: "2026-12-02T00:00:00.000Z" }];

  assert.deepEqual(await actions.saveLearningTaskList(tasks, PY), { ok: true, data: undefined });
  const loaded = await actions.loadLearningTaskList();
  assert.equal(loaded.ok && loaded.data[0].title, "Write tests");
  assert.equal(loaded.ok && loaded.data[0].done, true);

  signedInAs = "actions-other-user";
  await setSubjects(signedInAs, PY);
  assert.deepEqual(await actions.loadLearningTaskList(), { ok: true, data: [] });
  signedInAs = "actions-owner";
});

test("addGeneratedTasks adds new picks, reports the duplicates it skipped, and skips titles already on the list", async () => {
  signedInAs = "actions-add";
  await setSubjects(signedInAs, PY);
  const first = await actions.addGeneratedTasks([candidate({ title: "Build a CLI" }), candidate({ title: "Build a parser" })]);
  assert.equal(first.ok && first.data.added, 2);
  assert.equal(first.ok && first.data.message, "Added 2 tasks to your list.");

  const again = await actions.addGeneratedTasks([candidate({ title: "  build a CLI " }), candidate({ title: "Build a server" })]);
  assert.equal(again.ok && again.data.added, 1);
  assert.equal(again.ok && again.data.skipped, 1);
  assert.equal(again.ok && again.data.message, "Added 1 task to your list. 1 was already there.");
  assert.equal(again.ok && again.data.tasks.length, 3);
});

test("addGeneratedTasks with nothing picked, or with no subject, is refused", async () => {
  signedInAs = "actions-add-empty";
  await setSubjects(signedInAs, PY);
  assert.deepEqual(await actions.addGeneratedTasks([]), { ok: false, error: "Select at least one task to add." });

  signedInAs = "actions-add-nosubject";
  assert.deepEqual(await actions.addGeneratedTasks([candidate({ title: "Anything" })]), {
    ok: false,
    error: "Choose a master subject first from the Learn page.",
  });
});

test("the generate draft round-trips per user and starts empty", async () => {
  signedInAs = "actions-draft";
  await setSubjects(signedInAs, PY);
  const empty = await actions.loadLearningTaskDraft();
  assert.equal(empty.ok && empty.data.batch, null);
  assert.equal(empty.ok && empty.data.form.count, 3);

  const saved = await actions.saveLearningTaskDraft({
    form: { ...validForm, subject: "Rust" },
    batch: null,
  });
  assert.deepEqual(saved, { ok: true, data: undefined });
  const loaded = await actions.loadLearningTaskDraft();
  assert.equal(loaded.ok && loaded.data.form.subject, "Rust");
});

test("generating rejects an incomplete or invalid form before any model is called", async () => {
  signedInAs = "actions-generate";
  await setSubjects(signedInAs, PY);

  assert.deepEqual(await actions.generateLearningTasks({ subject: "x" } as unknown as TaskFormValues), {
    ok: false,
    error: "The form is incomplete. Reload the page and try again.",
  });
  assert.deepEqual(await actions.generateLearningTasks({ ...validForm, subject: "   " }), { ok: false, error: "Subject is required." });
  assert.deepEqual(await actions.generateLearningTasks({ ...validForm, goal: "x".repeat(501) }), {
    ok: false,
    error: "Goal must be 500 characters or fewer.",
  });
  const badLevel = await actions.generateLearningTasks({ ...validForm, currentLevel: "Guru" });
  assert.equal(badLevel.ok, false);
  assert.match(badLevel.ok ? "" : badLevel.error, /^Current level must be one of: /);
});
