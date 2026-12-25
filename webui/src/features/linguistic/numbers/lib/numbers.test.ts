import assert from "node:assert/strict";
import test from "node:test";
import { EMPTY_ANSWER, isComplete, isRight } from "./check";
import { KINDS, currencyFor, makeValue, spokenText } from "./values";

const text = (value: string) => ({ ...EMPTY_ANSWER, text: value });

let seed = 11;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

test("values stay in range for the level", () => {
  for (let i = 0; i < 300; i++) {
    const number = makeValue("number", "A1", "ja", 2026, random);
    assert.ok(number.kind === "number" && number.n >= 0 && number.n <= 100);
    const time = makeValue("time", "A1", "ja", 2026, random);
    assert.ok(time.kind === "time" && time.hour >= 1 && time.hour <= 12 && time.minute % 30 === 0);
    const date = makeValue("date", "B1", "ja", 2026, random);
    assert.ok(date.kind === "date" && date.year !== null && date.day <= new Date(Date.UTC(2001, date.month, 0)).getUTCDate());
  }
});

test("every kind produces text in several locales", () => {
  for (const tag of ["en", "ja", "ar", "hi", "de", "th"]) {
    for (const kind of KINDS) assert.ok(spokenText(makeValue(kind, "B2", tag, 2026, random), tag), `${tag} ${kind}`);
  }
  assert.equal(currencyFor("ja"), "JPY");
  assert.equal(currencyFor("zh-HK"), "HKD");
  assert.equal(spokenText({ kind: "phone", groups: ["090", "12"] }, "ja"), "0 9 0, 1 2");
});

test("numbers and prices accept separators and other digits", () => {
  assert.ok(isRight({ kind: "number", n: 1234 }, text("1,234")));
  assert.ok(isRight({ kind: "number", n: 1234 }, text("１２３４")));
  assert.ok(isRight({ kind: "number", n: 25 }, text("२५")));
  assert.ok(!isRight({ kind: "number", n: 25 }, text("52")));
  assert.ok(isRight({ kind: "price", amount: 1200, currency: "JPY" }, text("¥1,200")));
  assert.ok(isRight({ kind: "price", amount: 1200.5, currency: "EUR" }, text("1.200,50 €")));
});

test("times accept 24 and 12 hour forms", () => {
  const value = { kind: "time", hour: 15, minute: 30 } as const;
  for (const typed of ["15:30", "1530", "3:30", "3:30 pm"]) assert.ok(isRight(value, text(typed)), typed);
  for (const typed of ["3:30 am", "15:00", "half past three"]) assert.ok(!isRight(value, text(typed)), typed);
  assert.ok(isRight({ kind: "time", hour: 0, minute: 0 }, text("12:00")));
});

test("dates and phone numbers", () => {
  const date = { kind: "date", month: 3, day: 5, year: null } as const;
  assert.ok(isRight(date, { ...EMPTY_ANSWER, month: "3", day: "05" }));
  assert.ok(!isRight(date, { ...EMPTY_ANSWER, month: "5", day: "3" }));
  assert.ok(!isComplete({ ...date, year: 2026 }, { ...EMPTY_ANSWER, month: "3", day: "5" }));
  assert.ok(isRight({ kind: "phone", groups: ["090", "1234"] }, text("090-1234")));
});
