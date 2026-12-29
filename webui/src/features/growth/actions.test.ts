// src/features/growth/actions.test.ts
/**
 * Weekly Review server actions on a throwaway USER_DATA_DIR. The signed-in user is stubbed, so
 * the owner really comes from the identity guard and no session or browser is needed.
 * Week names come from the real clock in the same way the action reads it, so the tests pick
 * "this week" and "last week" from today's date.
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { previousWeekStart, weekStart } from "./lib/reviews";
import { finishedIn, inRange, lastSevenDays, sessionsIn, weekRange } from "./lib/links";

let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = {
  validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }),
};
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

// revalidatePath needs a Next request store, which a plain test run does not have. Make it a no-op.
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => {} } } as unknown as NodeJS.Module;

const userDataDir = mkdtempSync(path.join(tmpdir(), "growth-reviews-"));
process.env.USER_DATA_DIR = userDataDir;
const actions = require("./actions") as typeof import("./actions");
const reviews = require("./lib/reviews") as typeof import("./lib/reviews");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[cachePath];
});

const THIS_WEEK = weekStart(new Date());
const LAST_WEEK = previousWeekStart(new Date());
const OLD_WEEK = "2000-01-03";

const answers = { wentWell: "Spoke twice", blocked: "", changeNext: "" };

function stored(username: string): { week: string; wentWell: string }[] {
  try {
    return JSON.parse(readFileSync(path.join(userDataDir, username, `${reviews.REVIEW_NAMESPACE}.json`), "utf8"));
  } catch {
    return [];
  }
}

test("happy path: saving this week's review writes it for the signed-in owner", async () => {
  currentUser = "amy";
  const result = await actions.saveWeeklyReviewAction({ week: THIS_WEEK, ...answers });
  assert.deepEqual(result, { ok: true });
  const rows = stored("amy");
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.week, THIS_WEEK);
  assert.equal(rows[0]?.wentWell, "Spoke twice");
});

test("boundary: last week can be saved too, and text is trimmed", async () => {
  currentUser = "amy";
  const result = await actions.saveWeeklyReviewAction({ week: LAST_WEEK, wentWell: "  padded  ", blocked: "", changeNext: "" });
  assert.deepEqual(result, { ok: true });
  const saved = stored("amy").find((row) => row.week === LAST_WEEK);
  assert.equal(saved?.wentWell, "padded");
});

test("saving the same week again replaces the earlier answer", async () => {
  currentUser = "replace-user";
  await actions.saveWeeklyReviewAction({ week: THIS_WEEK, wentWell: "first", blocked: "", changeNext: "" });
  await actions.saveWeeklyReviewAction({ week: THIS_WEEK, wentWell: "second", blocked: "", changeNext: "" });
  const rows = stored("replace-user");
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.wentWell, "second");
});

test("invalid input: empty answers, bad date shape and an over-long answer are refused", async () => {
  currentUser = "invalid-user";
  const cases: [string, Parameters<typeof actions.saveWeeklyReviewAction>[0], string][] = [
    ["all blank", { week: THIS_WEEK, wentWell: "  ", blocked: "", changeNext: "" }, "Answer at least one question."],
    ["bad date", { week: "28/12/2026", ...answers }, "Invalid string: must match pattern /^\\d{4}-\\d{2}-\\d{2}$/"],
    ["too long", { week: THIS_WEEK, wentWell: "x".repeat(reviews.REVIEW_TEXT_MAX + 1), blocked: "", changeNext: "" }, `Keep each answer under ${reviews.REVIEW_TEXT_MAX} characters.`],
  ];
  for (const [, input, error] of cases) {
    assert.deepEqual(await actions.saveWeeklyReviewAction(input), { ok: false, error });
  }
  assert.deepEqual(stored("invalid-user"), []);
});

test("out of range: weeks other than this week and last week cannot be written", async () => {
  currentUser = "range-user";
  const result = await actions.saveWeeklyReviewAction({ week: OLD_WEEK, ...answers });
  assert.deepEqual(result, { ok: false, error: "Only this week and last week can be edited. Reload the page." });
  assert.deepEqual(stored("range-user"), []);
});

test("owner scope: one user's save never appears in another user's file", async () => {
  currentUser = "bea";
  await actions.saveWeeklyReviewAction({ week: THIS_WEEK, wentWell: "Bea's private note", blocked: "", changeNext: "" });
  assert.deepEqual(stored("carl"), []);
  assert.equal(stored("bea")[0]?.wentWell, "Bea's private note");
});

test("delete removes only the named week for the signed-in owner", async () => {
  currentUser = "dee";
  await actions.saveWeeklyReviewAction({ week: THIS_WEEK, ...answers });
  await actions.saveWeeklyReviewAction({ week: LAST_WEEK, ...answers });
  assert.deepEqual(await actions.deleteWeeklyReviewAction(LAST_WEEK), { ok: true });
  assert.deepEqual(stored("dee").map((row) => row.week), [THIS_WEEK]);
});

test("empty state: deleting a week that was never saved changes nothing", async () => {
  currentUser = "empty-user";
  assert.deepEqual(await actions.deleteWeeklyReviewAction(THIS_WEEK), { ok: true });
  assert.deepEqual(stored("empty-user"), []);
});

test("bad stored data: a damaged review file is refused and not overwritten", async () => {
  currentUser = "damaged-user";
  const dir = path.join(userDataDir, "damaged-user");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${reviews.REVIEW_NAMESPACE}.json`);
  writeFileSync(file, "{not json");
  const result = await actions.saveWeeklyReviewAction({ week: THIS_WEEK, ...answers });
  assert.equal(result.ok, false);
  assert.equal(readFileSync(file, "utf8"), "{not json");
});

// Pure week-range helpers that the recap and My Growth use.
const monday = "2026-12-21";
const sunday = "2026-12-27";

test("weekRange runs Monday to Sunday, including across a year end", () => {
  assert.deepEqual(weekRange(monday), { from: monday, to: sunday });
  assert.deepEqual(weekRange("2026-12-28"), { from: "2026-12-28", to: "2027-01-03" });
});

test("inRange is inclusive at both ends and excludes the day after", () => {
  const range = weekRange(monday);
  assert.equal(inRange(monday, range), true);
  assert.equal(inRange(sunday, range), true);
  assert.equal(inRange("2026-12-20", range), false);
  assert.equal(inRange("2026-12-28", range), false);
});

test("lastSevenDays includes today and the six days before it", () => {
  assert.deepEqual(lastSevenDays(new Date(2026, 11, 27, 12)), { from: "2026-12-21", to: "2026-12-27" });
});

test("finishedIn counts items by local day and ignores missing or invalid times", () => {
  const range = weekRange(monday);
  const items = [
    { id: "in", at: new Date(2026, 11, 23, 9).toISOString() },
    { id: "last-day", at: new Date(2026, 11, 27, 23).toISOString() },
    { id: "after", at: new Date(2026, 11, 28, 0, 1).toISOString() },
    { id: "none", at: null },
    { id: "junk", at: "not a date" },
  ];
  assert.deepEqual(finishedIn(items, (item) => item.at, range).map((item) => item.id), ["in", "last-day"]);
  assert.deepEqual(finishedIn([], (item: { at: string | null }) => item.at, range), []);
});

test("sessionsIn counts sessions and distinct days in range", () => {
  const range = weekRange(monday);
  const done = [{ date: "2026-12-21" }, { date: "2026-12-21" }, { date: "2026-12-24" }, { date: "2026-12-20" }];
  assert.deepEqual(sessionsIn(done, range), { sessions: 3, days: 2 });
  assert.deepEqual(sessionsIn([], range), { sessions: 0, days: 0 });
});
