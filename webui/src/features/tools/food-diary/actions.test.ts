import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

// The owner must come from the signed-in identity only. Stub the guard, then run the real actions.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

const userDataDir = mkdtempSync(path.join(tmpdir(), "food-diary-actions-"));
process.env.USER_DATA_DIR = userDataDir;
const actions = require("./actions") as typeof import("./actions");
const store = require("./lib/store") as typeof import("./lib/store");
const activityLog = require("@/features/activity-log/lib/store") as typeof import("@/features/activity-log/lib/store");

after(() => {
  delete require.cache[guardPath];
});

const CONSENT_REQUIRED = "Please agree to the food diary notice before you add food.";
// The device day is kept only when it is within two days of the server's, so use today.
const DAY = new Date().toISOString().slice(0, 10);

const meal = {
  day: DAY,
  time: "08:00",
  name: "Porridge",
  source: "manual" as const,
  basis: "estimate" as const,
  portion_assumed: "1 bowl",
  confidence: "medium" as const,
  notes: [],
  micronutrients: [],
  edited: false,
  calories_kcal: 300,
  protein_g: 10,
  carbs_g: 50,
  fat_g: 5,
  fibre_g: 6,
  sodium_mg: 100,
};

const supplement = {
  name: "Multivitamin",
  basis: "label" as const,
  portion_assumed: "1 tablet",
  notes: [],
  micronutrients: [],
};

async function consentFor(user: string) {
  currentUser = user;
  const result = await actions.acceptNoticeAction();
  assert.equal(result.ok, true);
}

test("nothing can be saved until the user has agreed to the notice", async () => {
  currentUser = "cara";
  const result = await actions.saveMealAction(meal);
  assert.deepEqual(result, { ok: false, error: CONSENT_REQUIRED });
  assert.equal((await store.readDiary("cara")).meals.length, 0);

  const shelf = await actions.saveSupplementAction(supplement);
  assert.deepEqual(shelf, { ok: false, error: CONSENT_REQUIRED });
  assert.equal((await store.readDiary("cara")).supplements.length, 0);
});

test("accepting the notice twice keeps the first agreement time", async () => {
  await consentFor("cara");
  const first = (await store.readDiary("cara")).consentAt;
  assert.notEqual(first, null);
  await consentFor("cara");
  assert.equal((await store.readDiary("cara")).consentAt, first);
});

test("a saved meal is stored for its owner with an id and a saved time", async () => {
  await consentFor("amy");
  const result = await actions.saveMealAction(meal);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.day, DAY);
  const [saved] = result.data.diary.meals;
  assert.equal(result.data.diary.meals.length, 1);
  assert.equal(saved.name, "Porridge");
  assert.ok(saved.id.length > 0);
  assert.ok(!Number.isNaN(Date.parse(saved.createdAt)));
});

test("another user cannot see or delete a meal that belongs to someone else", async () => {
  currentUser = "amy";
  const amyMealId = (await store.readDiary("amy")).meals[0].id;

  await consentFor("ben");
  const view = await actions.loadDiaryAction(DAY);
  assert.equal(view.ok, true);
  if (view.ok) assert.equal(view.data.diary.meals.length, 0);

  currentUser = "ben";
  const attempt = await actions.deleteMealAction(amyMealId);
  assert.equal(attempt.ok, true);
  assert.equal((await store.readDiary("amy")).meals.length, 1);
});

test("an invalid meal is refused and nothing is saved", async () => {
  currentUser = "amy";
  const before = (await store.readDiary("amy")).meals.length;
  const cases = [
    { ...meal, calories_kcal: 6000 },
    { ...meal, name: "   " },
    { ...meal, sodium_mg: -1 },
  ];
  for (const input of cases) {
    const result = await actions.saveMealAction(input);
    assert.equal(result.ok, false, JSON.stringify(input));
  }
  assert.equal((await store.readDiary("amy")).meals.length, before);
});

test("editing a meal replaces it, keeps its saved time, and an unknown id is refused", async () => {
  currentUser = "amy";
  const [original] = (await store.readDiary("amy")).meals;
  const edited = await actions.saveMealAction({ ...meal, name: "Porridge with honey", calories_kcal: 350 }, original.id);
  assert.equal(edited.ok, true);
  const after = (await store.readDiary("amy")).meals;
  assert.equal(after.length, 1);
  assert.equal(after[0].id, original.id);
  assert.equal(after[0].name, "Porridge with honey");
  assert.equal(after[0].createdAt, original.createdAt);

  const missing = await actions.saveMealAction(meal, "no-such-id");
  assert.deepEqual(missing, { ok: false, error: "That meal is no longer in your diary." });
});

test("deleting a meal removes it, and the last meal of a day clears that day's activity", async () => {
  currentUser = "amy";
  const activityKeys = async () => (await activityLog.readActivity("amy")).map((e) => e.key);
  assert.ok((await activityKeys()).includes(`food-day:${DAY}`));

  const [only] = (await store.readDiary("amy")).meals;
  const result = await actions.deleteMealAction(only.id);
  assert.equal(result.ok, true);
  assert.equal((await store.readDiary("amy")).meals.length, 0);
  assert.ok(!(await activityKeys()).includes(`food-day:${DAY}`));
});

test("a shelf supplement is saved, edited by id, and removed", async () => {
  currentUser = "amy";
  const added = await actions.saveSupplementAction(supplement);
  assert.equal(added.ok, true);
  if (!added.ok) return;
  const id = added.data.supplements[0].id;
  assert.equal(added.data.supplements[0].name, "Multivitamin");

  const renamed = await actions.saveSupplementAction({ ...supplement, name: "Iron tablet" }, id);
  assert.equal(renamed.ok, true);
  if (renamed.ok) assert.equal(renamed.data.supplements.length, 1);

  const gone = await actions.deleteSupplementAction(id);
  assert.equal(gone.ok, true);
  if (gone.ok) assert.equal(gone.data.supplements.length, 0);
});

test("an invalid supplement is refused, and a missing supplement cannot be edited", async () => {
  currentUser = "amy";
  const bad = await actions.saveSupplementAction({ ...supplement, name: "" });
  assert.deepEqual(bad, { ok: false, error: "Check the supplement details and try again." });

  const missing = await actions.saveSupplementAction(supplement, "no-such-id");
  assert.deepEqual(missing, { ok: false, error: "That supplement is no longer on your shelf." });
});

test("the calorie target accepts a whole number in range, and a very low one needs advice", async () => {
  currentUser = "amy";
  const cases = [
    { value: 1000, advised: undefined, ok: false },
    { value: 1000, advised: true, ok: true },
    { value: 1500, advised: undefined, ok: true },
    { value: 400, advised: true, ok: false },
    { value: 10001, advised: true, ok: false },
    { value: "abc", advised: true, ok: false },
  ];
  for (const c of cases) {
    const result = await actions.setCalorieTargetAction(c.value, c.advised);
    assert.equal(result.ok, c.ok, JSON.stringify(c));
  }
  assert.equal((await store.readDiary("amy")).calorieTarget, 1500);

  const cleared = await actions.setCalorieTargetAction("");
  assert.equal(cleared.ok, true);
  assert.equal((await store.readDiary("amy")).calorieTarget, null);
});

test("analysis checks the input before it calls a model, and needs consent", async () => {
  currentUser = "cara";
  const emptyText = await actions.analyzeFoodAction(null, "   ", "", "meal");
  assert.deepEqual(emptyText, { ok: false, error: "Add a photo or type what you ate." });

  const emptySupp = await actions.analyzeFoodAction(null, "", "", "supplement");
  assert.deepEqual(emptySupp, { ok: false, error: "Add a label photo or type the product name." });

  const tooLong = await actions.analyzeFoodAction(null, "x".repeat(5001), "", "meal");
  assert.equal(tooLong.ok, false);

  const notImage = await actions.analyzeFoodAction(new File(["hi"], "a.txt", { type: "text/plain" }), "", "", "meal");
  assert.deepEqual(notImage, { ok: false, error: "File must be an image." });

  currentUser = "eve";
  const noConsent = await actions.analyzeFoodAction(null, "two eggs", "", "meal");
  assert.deepEqual(noConsent, { ok: false, error: CONSENT_REQUIRED });
});

test("delete all clears meals, shelf and consent for the owner only", async () => {
  await consentFor("ben");
  await actions.saveMealAction({ ...meal, name: "Toast" });
  currentUser = "amy";
  await actions.saveMealAction(meal);

  currentUser = "ben";
  const cleared = await actions.deleteAllDiaryAction();
  assert.equal(cleared.ok, true);
  const benAfter = await store.readDiary("ben");
  assert.equal(benAfter.meals.length, 0);
  assert.equal(benAfter.consentAt, null);
  assert.equal((await store.readDiary("amy")).meals.length, 1);
});

test("a damaged diary file is reported and never overwritten by a save", async () => {
  currentUser = "dan";
  mkdirSync(path.join(userDataDir, "dan"), { recursive: true });
  const file = path.join(userDataDir, "dan", "food.diary.json");
  writeFileSync(file, JSON.stringify({ version: 2, meals: "broken" }));
  const before = readFileSync(file, "utf8");

  const load = await actions.loadDiaryAction(DAY);
  assert.equal(load.ok, false);

  const save = await actions.saveMealAction(meal);
  assert.equal(save.ok, false);
  assert.equal(readFileSync(file, "utf8"), before);
});
