import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { CAREER_LIMITS, EMPTY_CV, type Cv } from "./types";

// The owner must come from the signed-in identity only. Stub the guard, then run the real actions.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;
// Cache revalidation needs a running Next request; it is not what these tests check.
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => undefined } } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "career-cv-"));
const actions = require("./actions") as typeof import("./actions");
const store = require("./lib/store") as typeof import("./lib/store");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[cachePath];
});

const cv: Cv = { ...EMPTY_CV, name: "Alex Example", contact: "alex@example.com", summary: "Clerk, seeking shop work.", include: ["m1"] };

test("a saved CV is stored for its owner and read back unchanged", async () => {
  currentUser = "amy";
  const result = await actions.saveCvAction(cv);
  assert.deepEqual(result, { ok: true, data: null });
  assert.deepEqual((await store.readCareer("amy")).cv, cv);
});

test("the CV is not visible to another user", async () => {
  assert.deepEqual((await store.readCareer("ben")).cv, EMPTY_CV);
  currentUser = "ben";
  const saved = await actions.saveCvAction({ ...cv, name: "Ben Sample" });
  assert.equal(saved.ok, true);
  assert.equal((await store.readCareer("amy")).cv.name, "Alex Example");
  assert.equal((await store.readCareer("ben")).cv.name, "Ben Sample");
});

test("an invalid CV is refused and the saved one is kept", async () => {
  currentUser = "amy";
  const result = await actions.saveCvAction({ ...cv, summary: "x".repeat(CAREER_LIMITS.cv + 1) });
  assert.equal(result.ok, false);
  assert.equal((await store.readCareer("amy")).cv.summary, "Clerk, seeking shop work.");
});

test("a CV with a missing field is refused", async () => {
  currentUser = "amy";
  const result = await actions.saveCvAction({ name: "Alex" });
  assert.equal(result.ok, false);
  assert.equal((await store.readCareer("amy")).cv.name, "Alex Example");
});

test("a bad username cannot reach another user's data", async () => {
  await assert.rejects(store.readCareer("../amy"), /Invalid username/);
  await assert.rejects(store.readCareer(""), /Invalid username/);
});
