import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyDoc, normalizeBody, sleepTrend, weekMovement } from "./body";

const TODAY = "2026-12-25";

test("empty state: no nights or moves gives zero totals, not errors", () => {
  const weeks = sleepTrend([], TODAY);
  assert.equal(weeks.length, 4);
  assert.ok(weeks.every((week) => week.nights === 0 && week.average === null && week.spread === null));
  assert.deepEqual(weekMovement(emptyDoc(), TODAY), { minutes: 0, strengthDays: 0 });
});

test("happy path: a valid night is kept and counted in this week", () => {
  const doc = normalizeBody({ nights: [{ date: "2026-12-24", bed: "22:30", wake: "06:30", quality: null }] });
  assert.equal(doc.nights.length, 1);
  const thisWeek = sleepTrend(doc.nights, TODAY)[3];
  assert.equal(thisWeek.label, "This week");
  assert.equal(thisWeek.nights, 1);
  assert.equal(thisWeek.average, 8);
});

test("error path: unreadable data reads as an empty book, and bad records are dropped", () => {
  assert.deepEqual(normalizeBody("not an object"), emptyDoc());
  assert.deepEqual(normalizeBody(null), emptyDoc());
  const doc = normalizeBody({ nights: [{ date: "2026-12-24" }, { date: "2026-12-23", bed: "22:30", wake: "06:30", quality: null }] });
  assert.equal(doc.nights.length, 1);
  assert.equal(doc.nights[0].date, "2026-12-23");
});

test("shared by design: body records carry no skill tag and are not filtered by skill", () => {
  // Body data is personal health data shared across skills on purpose, so a night with no
  // masterSubjectId must survive the read unchanged.
  const doc = normalizeBody({ nights: [{ date: "2026-12-24", bed: "22:30", wake: "06:30", quality: null }] });
  assert.equal(doc.nights[0].date, "2026-12-24");
  assert.equal("masterSubjectId" in doc.nights[0], false);
});
