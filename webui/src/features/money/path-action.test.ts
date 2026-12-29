import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

// The owner must come from the signed-in identity only. Stub the guard, then run the real action.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

// revalidatePath needs a Next request context, so stub it as a no-op here.
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => undefined } } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "money-path-user-data-"));
const actions = require("./actions") as typeof import("./actions");
const store = require("../path/lib/store") as typeof import("../path/lib/store");
const { LIMITS, PathSchema } = require("../path/types") as typeof import("../path/types");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[cachePath];
});

const MONEY_GOAL = "Look after my money";
const goalsOf = async (username: string) => (await store.readPaths(username)).paths.map((p) => p.goal);

const otherPath = (index: number) => {
  const now = new Date().toISOString();
  return PathSchema.parse({
    id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    goal: `Learn skill ${index}`,
    field: "Work",
    pack: "general",
    stages: [],
    stageId: "",
    createdAt: now,
    updatedAt: now,
  });
};

test("adding the money path creates one money path for the owner and makes it active", async () => {
  currentUser = "amy";
  const result = await actions.addMoneyPathAction();
  assert.equal(result.ok, true);
  const doc = await store.readPaths("amy");
  assert.deepEqual(doc.paths.map((p) => p.goal), [MONEY_GOAL]);
  assert.equal(doc.activeId, doc.paths[0].id);
});

test("adding again does not duplicate the money path", async () => {
  currentUser = "amy";
  const result = await actions.addMoneyPathAction();
  assert.equal(result.ok, true);
  assert.equal((await goalsOf("amy")).filter((goal) => goal === MONEY_GOAL).length, 1);
});

test("the money path is added beside an existing path and does not take over the active one", async () => {
  currentUser = "ben";
  const work = otherPath(1);
  await store.updatePaths("ben", () => ({ activeId: work.id, paths: [work] }));

  const result = await actions.addMoneyPathAction();
  assert.equal(result.ok, true);
  const doc = await store.readPaths("ben");
  assert.deepEqual(doc.paths.map((p) => p.goal), ["Learn skill 1", MONEY_GOAL]);
  assert.equal(doc.activeId, work.id);
});

test("the money path is kept to the signed-in user", async () => {
  currentUser = "cara";
  assert.deepEqual(await goalsOf("cara"), []);
  await actions.addMoneyPathAction();
  assert.deepEqual(await goalsOf("cara"), [MONEY_GOAL]);
  currentUser = "amy";
  assert.equal((await goalsOf("amy")).length, 1);
});

test("a full path list refuses the money path without changing it", async () => {
  currentUser = "dan";
  const full = Array.from({ length: LIMITS.paths }, (_, index) => otherPath(index + 100));
  await store.updatePaths("dan", () => ({ activeId: full[0].id, paths: full }));

  const result = await actions.addMoneyPathAction();
  assert.equal(result.ok, false);
  assert.match(result.error ?? "", new RegExp(`${LIMITS.paths} paths`));
  const doc = await store.readPaths("dan");
  assert.equal(doc.paths.length, LIMITS.paths);
  assert.ok(!doc.paths.some((p) => p.goal === MONEY_GOAL));
});
