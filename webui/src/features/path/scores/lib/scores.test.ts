import test from "node:test";
import assert from "node:assert/strict";
import type { Metric, Score } from "../../types";
import { textCell, toCsv } from "./csv";
import { summarize } from "./stats";
import { formatValue, isValidDay, parseValue } from "./values";

const value = (text: string, unit: string) => {
  const parsed = parseValue(text, unit);
  return parsed.ok ? parsed.value : null;
};

test("times are read and written the way people say them", () => {
  assert.equal(value("2:05.4", "s"), 125.4);
  assert.equal(value("2:05,4", "s"), 125.4);
  assert.equal(value("1:02:05", "s"), 3725);
  assert.equal(value("58.4", "s"), 58.4);
  assert.equal(value("2:75", "s"), null);
  assert.equal(value("abc", "s"), null);
  assert.equal(value("0", "s"), null);
  assert.equal(formatValue(125.4, "s"), "2:05.4");
  assert.equal(formatValue(3725, "s"), "1:02:05");
  assert.equal(formatValue(58.4, "s"), "58.4 s");
  assert.equal(formatValue(119.999, "s"), "2:00");
});

test("numbers and percents are checked", () => {
  assert.equal(value("82%", "%"), 82);
  assert.equal(value("101", "%"), null);
  assert.equal(value("12,5", "kg"), 12.5);
  assert.equal(value("1,500", "kg"), null);
  assert.equal(value("1e5", "kg"), null);
  assert.equal(value("-2", ""), -2);
});

test("days must be real and not in the future", () => {
  assert.equal(isValidDay("2026-02-28", "2026-03-01"), true);
  assert.equal(isValidDay("2026-02-30", "2026-03-01"), false);
  assert.equal(isValidDay("2026-03-02", "2026-03-01"), false);
});

const race: Metric = { id: "m", pathId: "p", name: "800 m", unit: "s", better: "lower", target: 120 };
const score = (id: string, value: number, date: string): Score => ({ id, pathId: "p", metricId: "m", value, date, note: "" });

test("best, latest and target follow the direction", () => {
  const got = summarize(race, [score("b", 124, "2026-02-01"), score("a", 130, "2026-01-01"), score("c", 126, "2026-03-01")]);
  assert.equal(got.best?.id, "b");
  assert.equal(got.latest?.id, "c");
  assert.equal(got.previous?.id, "b");
  assert.equal(got.toTarget, 4);
  assert.equal(summarize(race, [score("a", 119, "2026-01-01")]).targetReached, true);
  assert.equal(summarize(race, []).best, null);
});

test("csv cells cannot start a formula", () => {
  for (const text of ["=1+1", "+1", "-1", "@x", "  =1", "\t1"]) assert.ok(textCell(text).startsWith("\"'"), text);
  assert.equal(textCell('say "hi"'), '"say ""hi"""');
  const csv = toCsv([{ ...race, name: "=HYPERLINK(1)" }], [score("a", 125.4, "2026-01-01")]);
  assert.match(csv, /"'=HYPERLINK\(1\)","2026-01-01","2:05.4",125.4,"s",""/);
});
