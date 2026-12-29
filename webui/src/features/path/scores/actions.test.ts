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
// revalidatePath only works inside a Next.js request, so the test replaces it with a no-op.
const cachePath = path.join(process.cwd(), "node_modules/next/cache.js");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => undefined } } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "scores-actions-"));
const actions = require("./actions") as typeof import("./actions");
const store = require("../lib/store") as typeof import("../lib/store");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[cachePath];
});

const NOW = "2026-01-01T00:00:00.000Z";
let seq = 0;

/** A fresh user with one path, so each test starts from an empty scoreboard. */
async function freshUser(): Promise<{ user: string; pathId: string }> {
  seq += 1;
  const user = `runner${seq}`;
  const pathId = `path-${seq}`;
  await store.updatePaths(user, () => ({
    activeId: pathId,
    paths: [{
      id: pathId, goal: "Run 800 m", field: "Athletics", pack: "sport", country: "", hoursPerWeek: null,
      stages: [{ id: "st1", title: "Base", summary: "", checkpoints: [] }], stageId: "st1",
      aiDrafted: false, sources: [], createdAt: NOW, updatedAt: NOW,
    }],
  }));
  currentUser = user;
  return { user, pathId };
}

async function addRaceMeasure(pathId: string, name = "800 m") {
  const made = await actions.saveMetricAction({ pathId, name, unit: "s", better: "lower", target: "2:00" });
  assert.equal(made.ok, true);
  return made.data;
}

test("a measure and a result are saved to the signed-in user's own path", async () => {
  const { user, pathId } = await freshUser();
  const metricId = await addRaceMeasure(pathId);
  const saved = await actions.saveScoreAction({ metricId, value: "2:05.4", date: "2020-01-02", note: "windy" });
  assert.equal(saved.ok, true);

  const doc = await store.readScores(user);
  assert.deepEqual(doc.metrics.map((m) => [m.id, m.target]), [[metricId, 120]]);
  assert.deepEqual(doc.scores.map((s) => [s.metricId, s.value, s.note]), [[metricId, 125.4, "windy"]]);
});

test("another user sees nothing and cannot change or delete the owner's results", async () => {
  const amy = await freshUser();
  const metricId = await addRaceMeasure(amy.pathId);
  const score = await actions.saveScoreAction({ metricId, value: "2:05", date: "2020-01-02", note: "" });
  assert.equal(score.ok, true);
  const amyScore = (await store.readScores(amy.user)).scores[0].id;

  const ben = await freshUser();
  currentUser = ben.user;
  assert.deepEqual(await store.readScores(ben.user), { metrics: [], scores: [] });
  assert.deepEqual(await actions.saveScoreAction({ metricId, value: "1:59", date: "2020-01-02", note: "" }),
    { ok: false, error: "That measure was not found. Reload the page." });
  assert.deepEqual(await actions.deleteMetricAction(metricId).then((r) => r.ok), true);
  await actions.deleteScoreAction(amyScore);

  currentUser = amy.user;
  const kept = await store.readScores(amy.user);
  assert.equal(kept.metrics.length, 1);
  assert.equal(kept.scores.length, 1);
});

test("a measure cannot be added to a path the user does not own", async () => {
  const amy = await freshUser();
  const ben = await freshUser();
  currentUser = ben.user;
  assert.deepEqual(await actions.saveMetricAction({ pathId: amy.pathId, name: "800 m", unit: "s", better: "lower", target: "" }),
    { ok: false, error: "That path was not found. Reload the page." });
  assert.deepEqual((await store.readScores(ben.user)).metrics, []);
});

const invalidCases: Array<{ label: string; run: (pathId: string, metricId: string) => Promise<unknown>; error: string }> = [
  { label: "blank measure name", run: (p) => actions.saveMetricAction({ pathId: p, name: "   ", unit: "s", better: "lower", target: "" }), error: "Give the measure a name." },
  { label: "target that is not a time", run: (p) => actions.saveMetricAction({ pathId: p, name: "Mile", unit: "s", better: "lower", target: "abc" }), error: "Target: Write the time like 2:05.4 (minutes:seconds) or 58.4 (seconds)." },
  { label: "duplicate measure name in any case", run: (p) => actions.saveMetricAction({ pathId: p, name: "800 M", unit: "s", better: "lower", target: "" }), error: "You already have a measure called “800 M”." },
  { label: "empty result", run: (_p, m) => actions.saveScoreAction({ metricId: m, value: "", date: "2020-01-02", note: "" }), error: "Type a result first." },
  { label: "result that is not a time", run: (_p, m) => actions.saveScoreAction({ metricId: m, value: "fast", date: "2020-01-02", note: "" }), error: "Write the time like 2:05.4 (minutes:seconds) or 58.4 (seconds)." },
  { label: "future date", run: (_p, m) => actions.saveScoreAction({ metricId: m, value: "2:05", date: "2999-01-01", note: "" }), error: "Pick a date that is today or earlier." },
  { label: "impossible date", run: (_p, m) => actions.saveScoreAction({ metricId: m, value: "2:05", date: "2020-02-30", note: "" }), error: "Pick a date that is today or earlier." },
];

for (const c of invalidCases) {
  test(`invalid input is refused with a plain message and nothing is written: ${c.label}`, async () => {
    const { user, pathId } = await freshUser();
    const metricId = await addRaceMeasure(pathId);
    const before = await store.readScores(user);
    const result = await c.run(pathId, metricId);
    assert.deepEqual(result, { ok: false, error: c.error });
    assert.deepEqual(await store.readScores(user), before);
  });
}

test("newBest is true only when a result beats every earlier one", async () => {
  const { pathId } = await freshUser();
  const metricId = await addRaceMeasure(pathId);
  const flags: boolean[] = [];
  for (const [value, date] of [["2:05", "2020-01-01"], ["2:10", "2020-01-02"], ["2:00", "2020-01-03"], ["2:04", "2020-01-04"], ["1:58", "2020-01-05"]] as const) {
    const r = await actions.saveScoreAction({ metricId, value, date, note: "" });
    assert.equal(r.ok, true);
    if (r.ok) flags.push(r.data.newBest);
  }
  assert.deepEqual(flags, [false, false, true, false, true]);
});

test("editing keeps the measure's unit, and a result id from another measure is refused", async () => {
  const { user, pathId } = await freshUser();
  const first = await addRaceMeasure(pathId, "800 m");
  const second = await addRaceMeasure(pathId, "Mile");
  const saved = await actions.saveScoreAction({ metricId: first, value: "2:05", date: "2020-01-02", note: "" });
  assert.equal(saved.ok, true);
  const scoreId = (await store.readScores(user)).scores[0].id;

  const renamed = await actions.saveMetricAction({ id: first, pathId, name: "800 m road", unit: "kg", better: "higher", target: "" });
  assert.equal(renamed.ok, true);
  const metric = (await store.readScores(user)).metrics.find((m) => m.id === first);
  assert.equal(metric?.unit, "s");
  assert.equal(metric?.better, "higher");

  assert.deepEqual(
    await actions.saveScoreAction({ id: scoreId, metricId: second, value: "2:01", date: "2020-01-02", note: "" }),
    { ok: false, error: "That result was not found. Reload the page." },
  );
});

test("deleting a measure removes its results too, and leaves the other measures alone", async () => {
  const { user, pathId } = await freshUser();
  const gone = await addRaceMeasure(pathId, "800 m");
  const kept = await addRaceMeasure(pathId, "Mile");
  await actions.saveScoreAction({ metricId: gone, value: "2:05", date: "2020-01-02", note: "" });
  await actions.saveScoreAction({ metricId: kept, value: "4:30", date: "2020-01-02", note: "" });

  const removed = await actions.deleteMetricAction(gone);
  assert.equal(removed.ok, true);
  const doc = await store.readScores(user);
  assert.deepEqual(doc.metrics.map((m) => m.id), [kept]);
  assert.deepEqual(doc.scores.map((s) => s.metricId), [kept]);
});
