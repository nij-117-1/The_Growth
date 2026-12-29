import assert from "node:assert/strict";
import test from "node:test";
import { EMPTY_ANSWER, asciiDigits, isComplete, isRight, type Answer } from "./check";
import type { Level } from "../../language-profiles/types";
import { currencyFor, makeValue, spokenText, type Kind, type Value } from "./values";

const text = (value: string): Answer => ({ ...EMPTY_ANSWER, text: value });
const sequence = (values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length] / 1000;
};

test("asciiDigits maps each script's digits to 0-9 and leaves other text alone", () => {
  const cases: [string, string][] = [
    ["١٢٣", "123"],
    ["۱۲۳", "123"],
    ["४२", "42"],
    ["๑๒", "12"],
    ["abc", "abc"],
    ["", ""],
  ];
  for (const [input, want] of cases) assert.equal(asciiDigits(input), want, input);
});

test("isComplete needs a digit for text kinds and every part for dates", () => {
  const number: Value = { kind: "number", n: 5 };
  assert.equal(isComplete(number, text("")), false);
  assert.equal(isComplete(number, text("   ")), false);
  assert.equal(isComplete(number, text("five")), false);
  assert.equal(isComplete(number, text("5")), true);

  const dated: Value = { kind: "date", month: 3, day: 5, year: 2026 };
  assert.equal(isComplete(dated, { ...EMPTY_ANSWER, month: "3", day: "5" }), false);
  assert.equal(isComplete(dated, { ...EMPTY_ANSWER, day: "5", year: "2026" }), false);
  assert.equal(isComplete(dated, { ...EMPTY_ANSWER, month: "3", day: "  ", year: "2026" }), false);
  assert.equal(isComplete(dated, { ...EMPTY_ANSWER, month: "3", day: "5", year: "2026" }), true);
});

test("wrong numbers, prices and phone digits are rejected", () => {
  const cases: [Value, string][] = [
    [{ kind: "number", n: 25 }, "24"],
    [{ kind: "number", n: 25 }, ""],
    [{ kind: "number", n: 25 }, "twenty five"],
    [{ kind: "price", amount: 350, currency: "JPY" }, "35"],
    [{ kind: "phone", groups: ["090", "1234"] }, "090-1235"],
    [{ kind: "phone", groups: ["090", "1234"] }, "090123"],
  ];
  for (const [value, typed] of cases) assert.equal(isRight(value, text(typed)), false, `${value.kind} ${typed}`);
});

test("prices in currencies without cents accept a thousands separator and no decimals", () => {
  const yen: Value = { kind: "price", amount: 12000, currency: "JPY" };
  assert.ok(isRight(yen, text("12,000")));
  assert.ok(isRight(yen, text("12000")));
  assert.ok(!isRight(yen, text("1,200")));
});

// Bug: an integer price in a cent currency (A1/A2 EUR or USD) was parsed as if the
// trailing ",00" or ".00" were part of the whole amount, so "350.00" read as 35000.
test("whole euro and dollar prices accept a typed .00 or ,00", () => {
  const eur: Value = { kind: "price", amount: 350, currency: "EUR" };
  assert.ok(isRight(eur, text("350")), "350");
  assert.ok(isRight(eur, text("350,00")), "350,00");
  assert.ok(isRight(eur, text("350.00")), "350.00");
  const usd: Value = { kind: "price", amount: 7, currency: "USD" };
  assert.ok(isRight(usd, text("$7.00")), "$7.00");
});

test("prices with cents accept both separators", () => {
  const cents: Value = { kind: "price", amount: 1200.5, currency: "EUR" };
  assert.ok(isRight(cents, text("1.200,50 €")));
  assert.ok(isRight(cents, text("1,200.50")));
  assert.ok(!isRight(cents, text("1200")));
});

test("times with am and pm mark the hour on a 12 hour clock", () => {
  const noon = { kind: "time", hour: 12, minute: 0 } as const;
  const midnight = { kind: "time", hour: 0, minute: 0 } as const;
  assert.ok(isRight(noon, text("12 pm")));
  assert.ok(isRight(midnight, text("12 am")));
  assert.ok(!isRight(noon, text("12 am")));
  assert.ok(!isRight(midnight, text("12 pm")));
  assert.ok(!isRight({ kind: "time", hour: 15, minute: 30 }, text("3:30 am")));
  assert.ok(!isRight({ kind: "time", hour: 15, minute: 30 }, text("13:30 pm")));
});

test("time rejects a wrong minute even when the hour is right", () => {
  assert.ok(!isRight({ kind: "time", hour: 9, minute: 15 }, text("9:45")));
  assert.ok(!isRight({ kind: "time", hour: 9, minute: 15 }, text("9")));
});

test("date ignores the year when the level does not ask for one", () => {
  const noYear = { kind: "date", month: 12, day: 25, year: null } as const;
  assert.ok(isRight(noYear, { ...EMPTY_ANSWER, month: "12", day: "25", year: "1999" }));
  assert.ok(!isRight(noYear, { ...EMPTY_ANSWER, month: "12", day: "24" }));
});

test("levels set the range, time steps and date years", () => {
  const levels: Level[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const random = sequence([1, 999, 500, 17, 873, 42, 611, 3, 960, 288]);
  for (const level of levels) {
    for (let i = 0; i < 50; i++) {
      const time = makeValue("time", level, "en", 2026, random);
      assert.ok(time.kind === "time");
      assert.equal(time.minute % ({ A1: 30, A2: 15, B1: 5, B2: 1, C1: 1, C2: 1 } as const)[level], 0, `${level} minute`);
      assert.ok(time.minute < 60);
      if (level === "A1") assert.ok(time.hour >= 1 && time.hour <= 12, `A1 hour ${time.hour}`);
      else assert.ok(time.hour >= 0 && time.hour <= 23);
    }
  }
  const a1Date = makeValue("date", "A1", "en", 2026, random);
  assert.ok(a1Date.kind === "date" && a1Date.year === null);
  const c1Date = makeValue("date", "C1", "en", 2026, random);
  assert.ok(c1Date.kind === "date" && c1Date.year !== null && c1Date.year >= 1996 && c1Date.year <= 2031);
});

test("phone groups grow with the level", () => {
  const random = sequence([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const shape = (level: Level) => {
    const value = makeValue("phone", level, "en", 2026, random);
    assert.ok(value.kind === "phone");
    return value.groups.map((group) => group.length);
  };
  assert.equal(shape("A1").length, 2);
  assert.equal(shape("A2").length, 3);
  assert.equal(shape("B2").length, 3);
  for (const group of shape("B1")) assert.ok(group >= 3 && group <= 4);
});

test("spoken text shows cents only when the amount has them", () => {
  const yen = spokenText({ kind: "price", amount: 350, currency: "JPY" }, "ja");
  assert.ok(/350/.test(yen), yen);
  const euro = spokenText({ kind: "price", amount: 350, currency: "EUR" }, "en");
  assert.ok(!/\.\d\d/.test(euro), euro);
  const withCents = spokenText({ kind: "price", amount: 350.5, currency: "EUR" }, "en");
  assert.ok(/\.50/.test(withCents), withCents);
});

test("date text names the month and omits the year when there is none", () => {
  const noYear = spokenText({ kind: "date", month: 7, day: 4, year: null }, "en");
  assert.ok(noYear.includes("July"), noYear);
  assert.ok(!/\b20\d\d\b/.test(noYear), noYear);
  const withYear = spokenText({ kind: "date", month: 7, day: 4, year: 2026 }, "en");
  assert.ok(withYear.includes("2026"), withYear);
});

test("currency falls back from region to language and then to USD", () => {
  const cases: [string, string][] = [
    ["ja", "JPY"],
    ["de-AT", "EUR"],
    ["zh-TW", "USD"],
    ["xx", "USD"],
  ];
  for (const [tag, want] of cases) assert.equal(currencyFor(tag), want, tag);
});

test("every kind is a known kind for the drill", () => {
  const kinds: Kind[] = ["number", "price", "time", "date", "phone"];
  for (const kind of kinds) {
    const value = makeValue(kind, "A2", "fr", 2026, () => 0.5);
    assert.equal(value.kind, kind);
  }
});
