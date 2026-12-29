/**
 * Tests for the RSS display formatters: refresh intervals, text truncation, and empty or invalid
 * dates. Relative times depend on the clock, so only fixed cases are checked here. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/utilities/rss/lib/format.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDate, formatInterval, formatRelativeTime, truncate } from "./format";

test("refresh intervals read as minutes, hours, or hours and minutes", () => {
  const cases: Array<[number, string]> = [
    [1, "1 min"],
    [45, "45 min"],
    [59, "59 min"],
    [60, "1 h"],
    [120, "2 h"],
    [150, "2 h 30 min"],
    [1440, "24 h"],
  ];
  for (const [minutes, text] of cases) assert.equal(formatInterval(minutes), text, String(minutes));
});

test("truncate keeps short text and cuts long text with an ellipsis", () => {
  assert.equal(truncate("Short text"), "Short text");
  assert.equal(truncate("abcdef", 3), "abc…");
  assert.equal(truncate("abc", 3), "abc");
});

test("truncate collapses whitespace before measuring", () => {
  assert.equal(truncate("  a \n\n  b  ", 10), "a b");
});

test("truncate does not leave a space before the ellipsis", () => {
  assert.equal(truncate("one two three", 4), "one…");
});

test("empty or unreadable dates format as an empty string", () => {
  for (const value of ["", "not a date"]) {
    assert.equal(formatDate(value), "", value);
    assert.equal(formatRelativeTime(value), "", value);
  }
});

test("a valid date formats to a non-empty label", () => {
  assert.notEqual(formatDate("2026-12-01T10:00:00.000Z"), "");
});
