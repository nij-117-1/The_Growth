/** Tests for turning the hours box into the saved value. Pure function, no browser needed. */
import test from "node:test";
import assert from "node:assert/strict";
import { toDetails } from "./DetailFields";

const base = { goal: "Become a chef", field: "Cooking", pack: "general" as const, country: "Exampleland" };

test("blank or non-numeric hours are saved as no hours", () => {
  for (const hours of ["", "   ", "lots", "NaN", "Infinity"]) {
    assert.equal(toDetails({ ...base, hours }).hoursPerWeek, null, `hours "${hours}"`);
  }
});

test("numeric hours are kept and clamped to 0 to 100", () => {
  const cases: [string, number][] = [
    ["6", 6],
    [" 12.5 ", 12.5],
    ["0", 0],
    ["-4", 0],
    ["250", 100],
    ["100", 100],
  ];
  for (const [hours, expected] of cases) {
    assert.equal(toDetails({ ...base, hours }).hoursPerWeek, expected, `hours "${hours}"`);
  }
});

test("the other answers are passed through unchanged", () => {
  assert.deepEqual(toDetails({ ...base, hours: "3" }), { ...base, hoursPerWeek: 3 });
});
