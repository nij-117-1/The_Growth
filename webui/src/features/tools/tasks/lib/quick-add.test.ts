// src/features/tools/tasks/lib/quick-add.test.ts
/** Tests for natural-language quick-add. Fixed "today" (Mon 28 Dec 2026), no clock. */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Label, Project } from "../types";
import { parseQuickAdd } from "./quick-add";

// Local-time date so the test does not depend on the time zone.
const TODAY = new Date(2026, 11, 28);

const projects: Project[] = [
  { id: "p-work", name: "Work", createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "p-side", name: "Side project", createdAt: "2026-01-01T00:00:00.000Z" },
];
const labels: Label[] = [
  { id: "l-phone", name: "phone", createdAt: "2026-01-01T00:00:00.000Z" },
];

const parse = (input: string) => parseQuickAdd(input, { today: TODAY, projects, labels });

test("parses title, date, priority, project and label from one line", () => {
  const result = parse("Call Ravi tomorrow p1 #Work @phone");
  assert.equal(result.title, "Call Ravi");
  assert.equal(result.dueDate, "2026-12-29");
  assert.equal(result.priority, 1);
  assert.equal(result.projectId, "p-work");
  assert.deepEqual(result.labelIds, ["l-phone"]);
  assert.ok(result.applied.includes("P1"));
  assert.ok(result.applied.includes("#Work"));
  assert.ok(result.applied.includes("@phone"));
});

test("date words resolve from the fixed today", () => {
  const cases: [string, string | null][] = [
    ["Pay bill today", "2026-12-28"],
    ["Pay bill tomorrow", "2026-12-29"],
    ["Pay bill tmr", "2026-12-29"],
    ["Pay bill next week", "2027-01-04"],
    ["Pay bill in 3 days", "2026-12-31"],
    ["Pay bill in 2 weeks", "2027-01-11"],
    ["Pay bill in 1 day", "2026-12-29"],
    ["Pay bill 2027-03-05", "2027-03-05"],
    ["Pay bill mon", "2026-12-28"],
    ["Pay bill fri", "2027-01-01"],
    ["Pay bill Tues", "2026-12-29"],
    ["Pay bill, fri.", "2027-01-01"],
    ["Pay bill", null],
  ];
  for (const [input, expected] of cases) {
    assert.equal(parse(input).dueDate, expected, input);
  }
});

test("invalid or out-of-range date phrases stay in the title", () => {
  const cases: [string, string][] = [
    ["Renew in 0 days", "Renew in 0 days"],
    ["Renew in 5000 days", "Renew in 5000 days"],
    ["Renew in days", "Renew in days"],
    ["Renew next month", "Renew next month"],
    ["Renew 2027-13-45", "Renew 2027-13-45"],
    ["Renew 2027-02-30", "Renew 2027-02-30"],
  ];
  for (const [input, title] of cases) {
    const result = parse(input);
    assert.equal(result.title, title, input);
  }
});

test("first date wins, later date words stay in the title", () => {
  const result = parse("Ship tomorrow today");
  assert.equal(result.dueDate, "2026-12-29");
  assert.equal(result.title, "Ship today");
});

test("priority accepts p1 to p4 only, first one wins", () => {
  assert.equal(parse("Task p4").priority, 4);
  assert.equal(parse("Task p5").priority, null);
  assert.equal(parse("Task p5").title, "Task p5");
  const twice = parse("Task p2 p3");
  assert.equal(twice.priority, 2);
  assert.equal(twice.title, "Task p3");
});

test("project and label match ignoring case and spaces, and must exist", () => {
  assert.equal(parse("Plan #work").projectId, "p-work");
  assert.equal(parse("Plan #side-project").projectId, "p-side");
  assert.equal(parse("Plan #Side Project").title, "Plan #Side Project");
  assert.equal(parse("Plan #Unknown").projectId, null);
  assert.equal(parse("Plan #Unknown").title, "Plan #Unknown");
  assert.equal(parse("Plan @nope").labelIds.length, 0);
});

test("the same label is not added twice", () => {
  const result = parse("Call @phone @Phone");
  assert.deepEqual(result.labelIds, ["l-phone"]);
});

test("a bare date word with no other text uses the input as the title", () => {
  const result = parse("tomorrow");
  assert.equal(result.title, "tomorrow");
  assert.equal(result.dueDate, "2026-12-29");
});

test("empty and whitespace input give an empty title and no fields", () => {
  for (const input of ["", "   "]) {
    const result = parse(input);
    assert.equal(result.title, "");
    assert.equal(result.dueDate, null);
    assert.equal(result.priority, null);
    assert.equal(result.projectId, null);
    assert.deepEqual(result.labelIds, []);
  }
});

test("title is capped at 200 characters", () => {
  const long = "x".repeat(260);
  assert.equal(parse(long).title.length, 200);
});

test("the lead-in word before a date goes with it", () => {
  const cases: [string, string][] = [
    ["Pay rent on friday", "Pay rent"],
    ["Call Ravi next fri", "Call Ravi"],
    ["Send report by tomorrow", "Send report"],
    ["Renew due 2027-03-05", "Renew"],
    ["Turn the lights on today", "Turn the lights on"],
  ];
  for (const [input, title] of cases) assert.equal(parse(input).title, title, input);
});

test("next <today's weekday> means a week from now", () => {
  assert.equal(parse("Review next monday").dueDate, "2027-01-04");
});

test("sat, sun and wed are dates only after a lead-in", () => {
  for (const input of ["Sit in the sun", "I sat with mum", "Plan to wed"]) {
    assert.equal(parse(input).dueDate, null, input);
    assert.equal(parse(input).title, input);
  }
  assert.equal(parse("Gym on sat").dueDate, "2027-01-02");
});

test("every ... sets a repeat only when asked for", () => {
  const repeat = (input: string) => parseQuickAdd(input, { today: TODAY, projects, labels, repeats: true });
  assert.deepEqual([repeat("Stretch every day").recurrence, repeat("Stretch every day").title], ["daily", "Stretch"]);
  const weekly = repeat("Bins every friday");
  assert.deepEqual([weekly.recurrence, weekly.dueDate, weekly.title], ["weekly", "2027-01-01", "Bins"]);
  assert.equal(repeat("Check every box").title, "Check every box");
  assert.equal(parse("Stretch every day").title, "Stretch every day");
});
