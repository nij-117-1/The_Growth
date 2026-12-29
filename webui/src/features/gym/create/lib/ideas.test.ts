import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMITS } from "../../types";
import { addIdea, emptyRound, formatRound, formatTime, MAX_IDEA_LENGTH, MAX_IDEAS, parseRound, type Round } from "./ideas";

test("parseRound accepts only the known steps", () => {
  const cases: [unknown, Round["step"]][] = [
    ["list", "list"],
    ["pick", "pick"],
    ["setup", "setup"],
    ["PICK", "setup"],
    [3, "setup"],
    [null, "setup"],
  ];
  for (const [step, expected] of cases) {
    assert.equal(parseRound(JSON.stringify({ step })).step, expected, JSON.stringify(step));
  }
});

test("parseRound keeps only allowed timer values", () => {
  const cases: [unknown, number][] = [
    [1, 1],
    [5, 5],
    [0, 0],
    [2, emptyRound.minutes],
    ["3", emptyRound.minutes],
    [undefined, emptyRound.minutes],
  ];
  for (const [minutes, expected] of cases) {
    assert.equal(parseRound(JSON.stringify({ minutes })).minutes, expected, JSON.stringify(minutes));
  }
});

test("parseRound only accepts a numeric end time", () => {
  assert.equal(parseRound(JSON.stringify({ endsAt: 1_700_000_000_000 })).endsAt, 1_700_000_000_000);
  assert.equal(parseRound(JSON.stringify({ endsAt: "soon" })).endsAt, 0);
  assert.equal(parseRound(JSON.stringify({})).endsAt, 0);
});

test("parseRound caps each text field at its limit", () => {
  const round = parseRound(
    JSON.stringify({
      topic: "t".repeat(LIMITS.prompt + 10),
      best: "b".repeat(MAX_IDEA_LENGTH + 10),
      improved: "i".repeat(LIMITS.response + 10),
    }),
  );
  assert.equal(round.topic.length, LIMITS.prompt);
  assert.equal(round.best.length, MAX_IDEA_LENGTH);
  assert.equal(round.improved.length, LIMITS.response);
});

test("parseRound replaces non-string text with an empty string", () => {
  const round = parseRound(JSON.stringify({ topic: 5, best: null, improved: ["x"] }));
  assert.equal(round.topic, "");
  assert.equal(round.best, "");
  assert.equal(round.improved, "");
});

test("parseRound drops non-string ideas and caps the list", () => {
  const many = Array.from({ length: MAX_IDEAS + 20 }, (_, i) => `idea ${i}`);
  const round = parseRound(JSON.stringify({ ideas: [1, ...many, null, { a: 1 }] }));
  assert.equal(round.ideas.length, MAX_IDEAS);
  assert.equal(round.ideas[0], "idea 0");
  assert.ok(round.ideas.every((item) => typeof item === "string"));
});

test("parseRound gives an empty list when ideas is not an array", () => {
  for (const ideas of ["a", 4, { 0: "a" }, null]) {
    assert.deepEqual(parseRound(JSON.stringify({ ideas })).ideas, [], JSON.stringify(ideas));
  }
});

test("parseRound treats valid JSON that is not an object as an empty round", () => {
  for (const raw of ["5", '"text"', "[]", "true"]) {
    assert.deepEqual(parseRound(raw), emptyRound, raw);
  }
});

test("addIdea trims and caps the length of a new idea", () => {
  const [kept] = addIdea([], `   ${"x".repeat(MAX_IDEA_LENGTH + 50)}   `);
  assert.equal(kept.length, MAX_IDEA_LENGTH);
  assert.equal(kept, "x".repeat(MAX_IDEA_LENGTH));
});

test("addIdea treats a repeat as a repeat after trimming and case folding", () => {
  assert.deepEqual(addIdea(["Soup"], "  sOUP  "), ["Soup"]);
});

test("addIdea adds to an empty list and does not change the list it was given", () => {
  const before = ["a"];
  const after = addIdea(before, "b");
  assert.deepEqual(after, ["b", "a"]);
  assert.deepEqual(before, ["a"]);
});

test("formatRound leaves out the made-better line when it is blank", () => {
  for (const improved of ["", "   "]) {
    const text = formatRound({ ideas: ["a"], best: "a", improved });
    assert.ok(!text.includes("Made better"), JSON.stringify(improved));
  }
});

test("formatRound writes the improved idea trimmed and lists every idea", () => {
  const text = formatRound({ ideas: ["second", "first"], best: "first", improved: "  make it free  " });
  assert.equal(text, "Best idea: first\n\nMade better: make it free\n\nAll ideas (2):\n- first\n- second");
});

test("formatRound handles an empty list", () => {
  assert.equal(formatRound({ ideas: [], best: "", improved: "" }), "Best idea: \n\nAll ideas (0):\n");
});

test("formatTime rounds seconds up and never goes below zero", () => {
  const cases: [number, string][] = [
    [-1, "0:00"],
    [0, "0:00"],
    [1, "0:01"],
    [59_001, "1:00"],
    [60_000, "1:00"],
    [3_599_000, "59:59"],
  ];
  for (const [ms, expected] of cases) {
    assert.equal(formatTime(ms), expected, `${ms} ms`);
  }
});
