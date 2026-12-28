/**
 * Tests for the Promises app's rules, using the shared pure model in features/people/lib/model.ts.
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/app/(authenticated)/organise/promises/promises.test.ts')"
 * Promises are stored per user with no master-subject tag, so they are not split by skill (see the page note).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { needsCheck, promiseSchema, validItems, type Promised } from "@/features/people/lib/model";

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
