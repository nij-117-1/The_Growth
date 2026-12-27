/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/memory-helper/lib/ics.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRetentionCalendar, escapeIcsText, parseStepOffset } from "./ics";

const NOW = new Date("2026-01-01T00:00:00Z");

test("reads day and week labels as day offsets (happy path)", () => {
  assert.equal(parseStepOffset("Day 3"), 3);
  assert.equal(parseStepOffset("Week 2"), 14);
  assert.equal(parseStepOffset("3 days"), 3);
  assert.equal(parseStepOffset("Today"), 0);
});

test("labels without a day-level time are not scheduled", () => {
  assert.equal(parseStepOffset("Step 3"), null);
  assert.equal(parseStepOffset("Month 1"), null);
});

test("builds one all-day event per scheduled step, dated from the start", () => {
  const { ics, scheduled, unscheduled } = buildRetentionCalendar({
    setName: "Planets",
    startDate: "2026-01-01",
    steps: [{ when: "Day 3", task: "Test yourself." }],
    now: NOW,
  });
  assert.equal(scheduled, 1);
  assert.deepEqual(unscheduled, []);
  assert.ok(ics.includes("DTSTART;VALUE=DATE:20260104"));
  assert.ok(ics.includes("DTEND;VALUE=DATE:20260105"));
  assert.ok(ics.includes("SUMMARY:Memory review: Planets (step 1)"));
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
});

test("empty plan gives a calendar with no events (empty state)", () => {
  const { ics, scheduled } = buildRetentionCalendar({ setName: "Set", startDate: "2026-01-01", steps: [], now: NOW });
  assert.equal(scheduled, 0);
  assert.ok(!ics.includes("BEGIN:VEVENT"));
});

test("steps without a usable day are listed as unscheduled, not exported", () => {
  const { scheduled, unscheduled } = buildRetentionCalendar({
    setName: "Set",
    startDate: "2026-01-01",
    steps: [{ when: "Step 3", task: "Later." }],
    now: NOW,
  });
  assert.equal(scheduled, 0);
  assert.deepEqual(unscheduled, [{ when: "Step 3", task: "Later." }]);
});

test("a malformed start date is rejected (error path)", () => {
  assert.throws(
    () => buildRetentionCalendar({ setName: "Set", startDate: "01/01/2026", steps: [], now: NOW }),
    /Start date must be YYYY-MM-DD/,
  );
});

test("escapes separators in text values", () => {
  assert.equal(escapeIcsText("a,b;c"), "a\\,b\\;c");
});
