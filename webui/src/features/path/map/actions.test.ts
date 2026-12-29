/**
 * Tests for the Path map server actions: owner scoping (one person cannot read or change another's
 * path), the path limit, the setup and edit checks that fail before any write, ticks, the stage and
 * active-path rules, and delete removing only that path's data. Template mode only: nothing here
 * calls a model or the web.
 *
 * The signed-in user comes from the session cookie, which does not exist outside a request, so the
 * identity lookup is replaced with a stub before the actions load. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/path/map/actions.test.ts
 */
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { readPaths } from "../lib/store";
import { LIMITS, type CareerPath } from "../types";
import { DetailsSchema } from "./types";

let signedInAs = "map-alice";

let actions: typeof import("./actions");
before(async () => {
  const guard = (await import("@/features/identity/lib/auth-guard")) as unknown as { validateIdentity: unknown };
  guard.validateIdentity = async () => ({ username: signedInAs, email: "", groups: [], mustChangePassword: false });
  // revalidatePath only works inside a Next.js request, so it is replaced with a no-op here.
  const cache = (await import("next/cache")) as unknown as { revalidatePath: unknown };
  cache.revalidatePath = () => undefined;
  actions = await import("./actions");
});

const CREATED = "2026-01-10T09:00:00.000Z";
const NO_CHANGE = { ok: false as const, error: "This path no longer exists. Reload the page." };

const setup = (overrides: Record<string, unknown> = {}) => ({
  goal: "Become a great teacher",
  field: "Teacher",
  pack: "general" as const,
  country: "Exampleland",
  hoursPerWeek: 5,
  now: "I am 16 and like maths.",
  mode: "template" as const,
  ...overrides,
});

function stage(id: string, checkpoints: string[] = ["Read the syllabus"], done = false) {
  return {
    id,
    title: `Stage ${id}`,
    summary: "",
    checkpoints: checkpoints.map((text, i) => ({ id: `${id}-c${i}`, text, done })),
  };
}

function path(id: string, overrides: Partial<CareerPath> = {}): CareerPath {
  return {
    id,
    goal: "Become a great teacher",
    field: "Teacher",
    pack: "general",
    country: "",
    hoursPerWeek: null,
    stages: [stage(`${id}-s1`), stage(`${id}-s2`, ["Teach a class"])],
    stageId: `${id}-s1`,
    aiDrafted: false,
    sources: [],
    createdAt: CREATED,
    updatedAt: CREATED,
    ...overrides,
  };
}

/** Gives a user a path doc with the given paths; the first one is active unless told otherwise. */
async function givePaths(username: string, paths: CareerPath[], activeId: string | null = paths[0]?.id ?? null) {
  await writeUserData(username, "path.paths", { activeId, paths });
}

test("a template path is created for the signed-in user, with unticked stages and the first stage current", async () => {
  signedInAs = "map-new-user";
  const result = await actions.createPathAction(setup());
  assert.deepEqual(result, { ok: true, data: { searched: true } });
  const doc = await readPaths(signedInAs);
  assert.equal(doc.paths.length, 1);
  const created = doc.paths[0];
  assert.equal(doc.activeId, created.id);
  assert.equal(created.goal, "Become a great teacher");
  assert.equal(created.country, "Exampleland");
  assert.equal(created.hoursPerWeek, 5);
  assert.equal(created.aiDrafted, false);
  assert.deepEqual(created.sources, []);
  assert.ok(created.stages.length >= 4);
  assert.equal(created.stageId, created.stages[0].id);
  assert.ok(created.stages.every((s) => s.checkpoints.every((item) => item.done === false)));
});

test("a setup with a missing goal or field is refused and writes nothing", async () => {
  signedInAs = "map-invalid-setup";
  const cases: [Record<string, unknown>, string | null][] = [
    [{ goal: "   " }, "Write your goal."],
    [{ field: "" }, "Write your field."],
    [{ pack: "astronaut" }, null],
    [{ hoursPerWeek: 101 }, null],
    [{ now: "x".repeat(1001) }, null],
    [{ mode: "robot" }, null],
  ];
  for (const [overrides, message] of cases) {
    const result = await actions.createPathAction(setup(overrides));
    assert.equal(result.ok, false, JSON.stringify(overrides));
    if (!result.ok) {
      assert.ok(result.error.length > 0);
      if (message) assert.equal(result.error, message);
    }
  }
  assert.deepEqual((await readPaths(signedInAs)).paths, []);
});

test("a user who already has the maximum number of paths cannot create another", async () => {
  signedInAs = "map-full";
  const full = Array.from({ length: LIMITS.paths }, (_, i) => path(`p-full-${i}`));
  await givePaths(signedInAs, full);
  const result = await actions.createPathAction(setup());
  assert.deepEqual(result, { ok: false, error: `You can keep ${LIMITS.paths} paths. Delete one you no longer need first.` });
  assert.equal((await readPaths(signedInAs)).paths.length, LIMITS.paths);
});

test("a path with a stage id that is not in the path is repaired to the first open stage", async () => {
  signedInAs = "map-stage-repair";
  await givePaths(signedInAs, [path("p-repair")]);
  assert.deepEqual(await actions.setStageAction("p-repair", "no-such-stage"), { ok: true, data: null });
  assert.equal((await readPaths(signedInAs)).paths[0].stageId, "p-repair-s1");
  assert.deepEqual(await actions.setStageAction("p-repair", "p-repair-s2"), { ok: true, data: null });
  assert.equal((await readPaths(signedInAs)).paths[0].stageId, "p-repair-s2");
});

test("ticking a checkpoint changes only that checkpoint on the user's own path", async () => {
  signedInAs = "map-tick-owner";
  await givePaths(signedInAs, [path("p-tick")]);
  assert.equal((await actions.tickAction("p-tick", "p-tick-s2-c0", true)).ok, true);
  const stored = (await readPaths(signedInAs)).paths[0];
  assert.equal(stored.stages[1].checkpoints[0].done, true);
  assert.equal(stored.stages[0].checkpoints[0].done, false);
  assert.equal((await actions.tickAction("p-tick", "p-tick-s2-c0", false)).ok, true);
  assert.equal((await readPaths(signedInAs)).paths[0].stages[1].checkpoints[0].done, false);
});

test("ticking an unknown checkpoint succeeds and leaves the path as it was", async () => {
  signedInAs = "map-tick-unknown";
  await givePaths(signedInAs, [path("p-tick-unknown")]);
  const before = await readPaths(signedInAs);
  assert.equal((await actions.tickAction("p-tick-unknown", "missing", true)).ok, true);
  assert.deepEqual((await readPaths(signedInAs)).paths[0].stages, before.paths[0].stages);
});

test("another user cannot tick, edit, confirm, switch or delete a path they do not own", async () => {
  const owner = "map-owner-a";
  const other = "map-intruder-b";
  await givePaths(owner, [path("p-private", { aiDrafted: true })]);
  await givePaths(other, [path("p-other")]);

  signedInAs = other;
  assert.deepEqual(await actions.tickAction("p-private", "p-private-s1-c0", true), NO_CHANGE);
  assert.deepEqual(await actions.setStageAction("p-private", "p-private-s2"), NO_CHANGE);
  assert.deepEqual(await actions.confirmPathAction("p-private"), NO_CHANGE);
  assert.deepEqual(
    await actions.saveDetailsAction("p-private", { goal: "Hacked", field: "Teacher", pack: "general", country: "", hoursPerWeek: null }),
    NO_CHANGE,
  );
  assert.deepEqual(await actions.saveStagesAction("p-private", []), NO_CHANGE);
  // Deleting an id the user does not have is a harmless no-op for them.
  assert.deepEqual(await actions.deletePathAction("p-private"), { ok: true, data: null });

  const ownerDoc = await readPaths(owner);
  assert.equal(ownerDoc.paths.length, 1);
  assert.equal(ownerDoc.paths[0].goal, "Become a great teacher");
  assert.equal(ownerDoc.paths[0].aiDrafted, true);
  assert.equal(ownerDoc.paths[0].stages[0].checkpoints[0].done, false);
  assert.equal((await readPaths(other)).paths[0].id, "p-other");
});

test("saving edited stages keeps ticks and rejects invalid or oversized lists", async () => {
  signedInAs = "map-edit";
  const ticked = path("p-edit");
  ticked.stages[0].checkpoints[0].done = true;
  await givePaths(signedInAs, [ticked]);

  const edited = structuredClone(ticked.stages).map((s) => ({ ...s, checkpoints: s.checkpoints.map((c) => ({ ...c, done: false })) }));
  edited[0].title = "Renamed stage";
  assert.deepEqual(await actions.saveStagesAction("p-edit", edited), { ok: true, data: null });
  const saved = (await readPaths(signedInAs)).paths[0];
  assert.equal(saved.stages[0].title, "Renamed stage");
  assert.equal(saved.stages[0].checkpoints[0].done, true, "a tick made before editing is not lost");

  const bad = [
    { ...edited[0], title: "   " },
    { ...edited[0], checkpoints: [{ ...edited[0].checkpoints[0], text: "" }] },
    "not a list",
  ];
  for (const input of bad) {
    const result = await actions.saveStagesAction("p-edit", Array.isArray(input) ? input : [input]);
    assert.deepEqual(result, { ok: false, error: "Every stage needs a name, and every checkpoint needs some text." });
  }
  const tooMany = Array.from({ length: LIMITS.stages + 1 }, (_, i) => stage(`x${i}`));
  assert.equal((await actions.saveStagesAction("p-edit", tooMany)).ok, false);
  assert.equal((await readPaths(signedInAs)).paths[0].stages[0].title, "Renamed stage");
});

test("saving details checks the goal and field and updates the path when they are valid", async () => {
  signedInAs = "map-details";
  await givePaths(signedInAs, [path("p-details")]);
  const blank = await actions.saveDetailsAction("p-details", { goal: " ", field: "Teacher", pack: "general", country: "", hoursPerWeek: null });
  assert.deepEqual(blank, { ok: false, error: "Write your goal." });
  assert.equal((await readPaths(signedInAs)).paths[0].goal, "Become a great teacher");

  const ok = await actions.saveDetailsAction("p-details", { goal: "  Be a head teacher  ", field: "Teacher", pack: "general", country: "Exampleland", hoursPerWeek: 3 });
  assert.deepEqual(ok, { ok: true, data: null });
  const stored = (await readPaths(signedInAs)).paths[0];
  assert.equal(stored.goal, "Be a head teacher");
  assert.equal(stored.country, "Exampleland");
  assert.equal(stored.hoursPerWeek, 3);
});

test("confirming an AI draft clears the draft flag", async () => {
  signedInAs = "map-confirm";
  await givePaths(signedInAs, [path("p-confirm", { aiDrafted: true })]);
  assert.deepEqual(await actions.confirmPathAction("p-confirm"), { ok: true, data: null });
  assert.equal((await readPaths(signedInAs)).paths[0].aiDrafted, false);
});

test("switching to a path makes it active, and an empty or unknown id is refused", async () => {
  signedInAs = "map-switch";
  await givePaths(signedInAs, [path("p-one"), path("p-two")], "p-one");
  assert.deepEqual(await actions.switchPathAction("p-two"), { ok: true, data: null });
  assert.equal((await readPaths(signedInAs)).activeId, "p-two");

  assert.equal((await actions.switchPathAction("")).ok, false);
  // An id the user does not have is not kept as active: the stored view falls back to a real path.
  assert.equal((await actions.switchPathAction("p-not-mine")).ok, true);
  assert.equal((await readPaths(signedInAs)).activeId, "p-one");
});

test("deleting a path removes it and only that path's scores; other paths keep theirs", async () => {
  signedInAs = "map-delete";
  await givePaths(signedInAs, [path("p-gone"), path("p-stay")], "p-gone");
  await writeUserData(signedInAs, "path.scores", {
    metrics: [
      { id: "m1", pathId: "p-gone", name: "Speed", unit: "s", better: "lower", target: null },
      { id: "m2", pathId: "p-stay", name: "Reps", unit: "", better: "higher", target: null },
    ],
    scores: [
      { id: "s1", pathId: "p-gone", metricId: "m1", value: 12, date: "2026-02-01", note: "" },
      { id: "s2", pathId: "p-stay", metricId: "m2", value: 8, date: "2026-02-01", note: "" },
    ],
  });

  assert.deepEqual(await actions.deletePathAction("p-gone"), { ok: true, data: null });
  const doc = await readPaths(signedInAs);
  assert.deepEqual(doc.paths.map((p) => p.id), ["p-stay"]);
  assert.equal(doc.activeId, "p-stay");
  const scores = (await readUserData<unknown>(signedInAs, "path.scores", null)) as { metrics: { pathId: string }[]; scores: { pathId: string }[] };
  assert.deepEqual(scores.metrics.map((m) => m.pathId), ["p-stay"]);
  assert.deepEqual(scores.scores.map((s) => s.pathId), ["p-stay"]);
});

test("an empty path id is refused by every action that takes one", async () => {
  signedInAs = "map-empty-id";
  await givePaths(signedInAs, [path("p-empty")]);
  const results = await Promise.all([
    actions.deletePathAction(""),
    actions.tickAction("", "x", true),
    actions.confirmPathAction(""),
    actions.redraftPathAction("", "now"),
  ]);
  for (const result of results) assert.equal(result.ok, false);
  assert.equal((await readPaths(signedInAs)).paths.length, 1);
});

test("redrafting a path that is not the user's changes nothing and makes no model call", async () => {
  const owner = "map-draft-owner";
  signedInAs = "map-draft-other";
  await givePaths(owner, [path("p-draft")]);
  assert.deepEqual(await actions.redraftPathAction("p-draft", "I am 16"), NO_CHANGE);
  assert.deepEqual((await readPaths(owner)).paths[0].stages, path("p-draft").stages);
});

test("the details schema trims text and bounds hours", () => {
  assert.equal(DetailsSchema.parse({ goal: " Chef ", field: " Cooking ", pack: "general", country: "", hoursPerWeek: 0 }).goal, "Chef");
  assert.equal(DetailsSchema.safeParse({ goal: "Chef", field: "Cooking", pack: "general", country: "", hoursPerWeek: -1 }).success, false);
  assert.equal(DetailsSchema.safeParse({ goal: "Chef", field: "Cooking", pack: "general", country: "", hoursPerWeek: 100 }).success, true);
  assert.equal(DetailsSchema.safeParse({ goal: "Chef", field: "Cooking", pack: "general", country: "", hoursPerWeek: 100.5 }).success, false);
});
