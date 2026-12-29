/**
 * Edge cases for the retention calendar: label parsing, date arithmetic, RFC 5545 folding and escaping.
 * Run from webui/ with: node /tmp/opencode/run-test.cjs src/features/learning/memory-helper/lib/ics-rules.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRetentionCalendar, escapeIcsText, foldIcsLine, parseMonthOffset, parseStepOffset } from "./ics";

const NOW = new Date("2026-01-01T00:00:00Z");

/** Undoes RFC 5545 line folding so assertions can read whole properties. */
function unfold(ics: string): string {
  return ics.replace(/\r\n /g, "");
}

test("parses day and week labels in several spellings (table)", () => {
  const cases: Array<[string, number | null]> = [
    ["Day 10", 10],
    ["day #2", 2],
    ["2 weeks", 14],
    ["Week 1", 7],
    ["After 1 week", 7],
    ["Tomorrow", 1],
    ["Today: quick check", 0],
    ["", null],
    ["Day", null],
    ["Month 2", null],
    ["2 months", null],
  ];
  for (const [when, expected] of cases) {
    assert.equal(parseStepOffset(when), expected, `parseStepOffset(${JSON.stringify(when)})`);
  }
});

test("parses month labels and ignores non-month labels (table)", () => {
  const cases: Array<[string, number | null]> = [
    ["Month 1", 1],
    ["2 months", 2],
    ["Day 3", null],
    ["Step 2", null],
  ];
  for (const [when, expected] of cases) {
    assert.equal(parseMonthOffset(when), expected, `parseMonthOffset(${JSON.stringify(when)})`);
  }
});

test("dates steps across a year boundary and a leap day", () => {
  const yearEnd = buildRetentionCalendar({
    setName: "Set",
    startDate: "2026-12-31",
    steps: [{ when: "Day 1", task: "Next year." }],
    now: NOW,
  });
  assert.ok(yearEnd.ics.includes("DTSTART;VALUE=DATE:20270101"));
  assert.ok(yearEnd.ics.includes("DTEND;VALUE=DATE:20270102"));

  const leap = buildRetentionCalendar({
    setName: "Set",
    startDate: "2028-02-28",
    steps: [{ when: "Day 1", task: "Leap day." }],
    now: NOW,
  });
  assert.ok(leap.ics.includes("DTSTART;VALUE=DATE:20280229"));
});

test("a month offset from the 31st lands on a real date in the target month", () => {
  // January 31 plus one month has no 31 February, so the review must not spill into March.
  const { ics } = buildRetentionCalendar({
    setName: "Set",
    startDate: "2026-01-31",
    steps: [{ when: "Month 1", task: "Check again." }],
    now: NOW,
  });
  assert.ok(ics.includes("DTSTART;VALUE=DATE:20260228"), "expected the review on 28 February 2026");
});

test("a step with no usable day is counted as unscheduled, and the numbering keeps the original position", () => {
  const { ics, scheduled, unscheduled } = buildRetentionCalendar({
    setName: "Set",
    startDate: "2026-01-01",
    steps: [
      { when: "Step 1", task: "Skipped." },
      { when: "Day 7", task: "Scheduled." },
    ],
    now: NOW,
  });
  assert.equal(scheduled, 1);
  assert.deepEqual(unscheduled, [{ when: "Step 1", task: "Skipped." }]);
  const text = unfold(ics);
  assert.ok(text.includes("SUMMARY:Memory review: Set (step 2)"));
  assert.ok(text.includes("DESCRIPTION:Step 2 of 2 (Day 7)\\n\\nScheduled."));
});

test("an empty set name falls back to 'saved set', and a long name is cut to 60 characters", () => {
  const blank = buildRetentionCalendar({ setName: "   ", startDate: "2026-01-01", steps: [{ when: "Day 1", task: "x" }], now: NOW });
  assert.ok(unfold(blank.ics).includes("SUMMARY:Memory review: saved set (step 1)"));

  const longName = "A".repeat(80);
  const long = buildRetentionCalendar({ setName: longName, startDate: "2026-01-01", steps: [{ when: "Day 1", task: "x" }], now: NOW });
  assert.ok(unfold(long.ics).includes(`SUMMARY:Memory review: ${"A".repeat(60)}…`));
});

test("keeps every physical line within 75 octets, including multi-byte text", () => {
  const folded = foldIcsLine("é".repeat(60));
  for (const line of folded.split("\r\n")) {
    assert.ok(Buffer.byteLength(line, "utf8") <= 75, `line too long: ${Buffer.byteLength(line, "utf8")} octets`);
  }
  // Folding never splits a character, so joining the pieces gives back the original text.
  assert.equal(folded.split("\r\n").map((line, index) => (index === 0 ? line : line.slice(1))).join(""), "é".repeat(60));
});

test("a short line is not folded at all (boundary)", () => {
  assert.equal(foldIcsLine("BEGIN:VEVENT"), "BEGIN:VEVENT");
  const exact = "x".repeat(75);
  assert.equal(foldIcsLine(exact), exact);
});

test("escapes backslashes, commas, semicolons and newlines (table)", () => {
  const cases: Array<[string, string]> = [
    ["back\\slash", "back\\\\slash"],
    ["one,two", "one\\,two"],
    ["a;b", "a\\;b"],
    ["line one\nline two", "line one\\nline two"],
    ["windows\r\nbreak", "windows\\nbreak"],
    ["plain", "plain"],
  ];
  for (const [input, expected] of cases) {
    assert.equal(escapeIcsText(input), expected, `escapeIcsText(${JSON.stringify(input)})`);
  }
});

test("a task with separators is escaped inside the event description", () => {
  const { ics } = buildRetentionCalendar({
    setName: "Set",
    startDate: "2026-01-01",
    steps: [{ when: "Day 1", task: "Say cat, dog; then bird." }],
    now: NOW,
  });
  assert.ok(unfold(ics).includes("DESCRIPTION:Step 1 of 1 (Day 1)\\n\\nSay cat\\, dog\\; then bird."));
});
