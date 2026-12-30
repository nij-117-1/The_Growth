/**
 * Tests for the Promises app's rules, using the shared pure model in features/people/lib/model.ts.
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/app/(authenticated)/personal/promises/promises.test.ts')"
 * Promises are stored per user with no master-subject tag, so they are not split by skill.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { needsCheck, promiseSchema, validItems, type Promised } from "@/features/people/lib/model";
import { groupPromises, promiseSummary } from "@/features/people/components/promise-sections";

const base: Promised = { id: "p1", text: "Call Gran on Sunday", createdDay: "2026-12-01", checkedDay: "2026-12-01", status: "open" };

test("happy path: a valid promise is accepted and trimmed", () => {
  const parsed = promiseSchema.safeParse({ ...base, text: "  Send the notes  " });
  assert.equal(parsed.success, true);
  if (parsed.success) assert.equal(parsed.data.text, "Send the notes");
});

test("empty state: nothing stored gives an empty list, not an error", () => {
  assert.deepEqual(validItems(promiseSchema, undefined), []);
  assert.deepEqual(validItems(promiseSchema, null), []);
});

test("weekly check: an open promise is due after seven days, a kept one never is", () => {
  assert.equal(needsCheck(base, "2026-12-07"), false);
  assert.equal(needsCheck(base, "2026-12-08"), true);
  assert.equal(needsCheck({ ...base, status: "kept" }, "2026-12-30"), false);
});

test("error path: an empty text, a bad status, or a bad date is rejected and dropped from the list", () => {
  assert.equal(promiseSchema.safeParse({ ...base, text: "   " }).success, false);
  assert.equal(promiseSchema.safeParse({ ...base, status: "done" }).success, false);
  assert.equal(promiseSchema.safeParse({ ...base, createdDay: "01/12/2026" }).success, false);
  assert.deepEqual(validItems(promiseSchema, [base, { id: "bad" }]), [base]);
});

test("screen groups: a weekly check comes first, most overdue first, then open, not kept and kept", () => {
  const today = "2026-12-30";
  const due1: Promised = { ...base, id: "d1", checkedDay: "2026-12-20" };
  const due2: Promised = { ...base, id: "d2", checkedDay: "2026-12-16" };
  const open: Promised = { ...base, id: "o1", checkedDay: "2026-12-29" };
  const missed: Promised = { ...base, id: "m1", status: "missed", checkedDay: "2026-12-01" };
  const kept: Promised = { ...base, id: "k1", status: "kept", checkedDay: "2026-12-01" };
  const groups = groupPromises([open, kept, due1, missed, due2], today);
  assert.deepEqual(groups.due.map((p) => p.id), ["d2", "d1"]);
  assert.deepEqual(groups.open.map((p) => p.id), ["o1"]);
  assert.deepEqual(groups.missed.map((p) => p.id), ["m1"]);
  assert.deepEqual(groups.kept.map((p) => p.id), ["k1"]);
});

test("screen groups: a missed promise is never due for a check, even when old", () => {
  const groups = groupPromises([{ ...base, status: "missed", checkedDay: "2026-11-01" }], "2026-12-30");
  assert.equal(groups.due.length, 0);
  assert.equal(groups.missed.length, 1);
});

test("empty state: no promises gives no groups and an empty summary", () => {
  const groups = groupPromises([], "2026-12-30");
  assert.equal(promiseSummary(groups), "");
});

test("summary is counts only, with no score: it lists only the groups that have items", () => {
  const groups = groupPromises(
    [
      { ...base, id: "a", checkedDay: "2026-12-01" },
      { ...base, id: "b", checkedDay: "2026-12-29" },
      { ...base, id: "c", status: "kept" },
    ],
    "2026-12-30",
  );
  assert.equal(promiseSummary(groups), "1 to check · 1 open · 1 kept");
});
