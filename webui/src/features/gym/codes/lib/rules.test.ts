/** Rules for the Codebreaker: which codes are offered, what hints say, how answers are checked, and how the level moves. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { CODE_KINDS, CODE_NAMES, encrypt, hintFor, LEVELS, optionsFor, sameAnswer, solutionSteps, type CodeKind, type Level } from "./ciphers";
import { normalizeProgress, record, type CodeProgress, type Outcome } from "./progress";

test("the offered codes grow with the level, and level 1 already offers a real choice", () => {
  const cases: [Level, CodeKind[]][] = [
    [1, ["reversed", "first-letters", "caesar", "atbash"]],
    [2, ["reversed", "first-letters", "caesar", "atbash"]],
    [3, ["reversed", "first-letters", "caesar", "atbash", "numbers", "morse", "polybius"]],
  ];
  for (const [level, expected] of cases) assert.deepEqual(optionsFor(level), expected, `level ${level}`);
});

test("every code kind has a level and a display name", () => {
  const inLevels = Object.values(LEVELS).flatMap((l) => [...l.kinds]).sort();
  assert.deepEqual(inLevels, [...CODE_KINDS].sort());
  for (const kind of CODE_KINDS) assert.ok(CODE_NAMES[kind].length > 0, kind);
});

test("hints get more direct: the first two name a method, the third gives the start of the answer", () => {
  const cipher = { kind: "reversed" as const, plaintext: "HOLD THE LINE", shift: 0 };
  assert.equal(hintFor(cipher, 0), "Read the last few characters first. Do any look like words?");
  assert.equal(hintFor(cipher, 1), "The whole message is written back to front.");
  assert.equal(hintFor(cipher, 2), "The answer starts with “HO”.");
});

test("the Caesar hint states the shift, and the third hint of a short word gives at least two letters", () => {
  assert.equal(hintFor({ kind: "caesar", plaintext: "HOLD IT", shift: 7 }, 2), "The shift is 7: move each letter back 7 places.");
  assert.equal(hintFor({ kind: "numbers", plaintext: "STEAMY ROOF", shift: 0 }, 2), "The answer starts with “STE”.");
});

test("the solution steps name the code, the tell, the method and the message", () => {
  assert.deepEqual(solutionSteps({ kind: "caesar", plaintext: "HOLD IT", shift: 3 }), [
    `Code: ${CODE_NAMES.caesar}.`,
    `Tell: ${hintFor({ kind: "caesar", plaintext: "", shift: 0 }, 0)}`,
    "Method: Move each letter back 3 places.",
    "Message: HOLD IT",
  ]);
});

test("Polybius answers treat J as I, and other codes keep every letter that matters", () => {
  assert.ok(sameAnswer("polybius", "JOIN", "IOIN"));
  assert.ok(!sameAnswer("morse", "JOIN", "IOIN"));
  assert.ok(sameAnswer("numbers", "a-b / c!", "ABC"), "letters only: spacing and symbols do not count");
  assert.ok(!sameAnswer("atbash", "ABC", "ABD"));
});

test("a Caesar shift wraps at the end of the alphabet", () => {
  assert.equal(encrypt({ kind: "caesar", plaintext: "XYZ", shift: 3 }), "ABC");
  assert.equal(encrypt({ kind: "polybius", plaintext: "J", shift: 0 }), "24");
});

const base: CodeProgress = normalizeProgress({});
const outcome = (over: Partial<Outcome> = {}): Outcome => ({
  id: "case", kind: "atbash", level: 1, identified: true, solved: true, hints: 0, ...over,
});

test("two clean solves in a row at the current level raise the level, and the cap is level 3", () => {
  let progress = record(base, outcome({ id: "a" }));
  assert.equal(progress.level, 1);
  assert.equal(progress.streak, 1);
  progress = record(progress, outcome({ id: "b" }));
  assert.equal(progress.level, 2);
  assert.equal(progress.streak, 0);
  progress = record(progress, outcome({ id: "c", level: 2 }));
  progress = record(progress, outcome({ id: "d", level: 2 }));
  assert.equal(progress.level, 3);
  progress = record(progress, outcome({ id: "e", level: 3 }));
  progress = record(progress, outcome({ id: "f", level: 3 }));
  assert.equal(progress.level, 3, "never above level 3");
});

test("a clean solve needs the right code and at most one hint", () => {
  const cases: [string, Partial<Outcome>][] = [
    ["wrong code", { identified: false }],
    ["two hints", { hints: 2 }],
    ["not solved", { solved: false }],
  ];
  for (const [label, over] of cases) {
    let progress = record(base, outcome({ id: "a" }));
    progress = record(progress, outcome({ id: "b", ...over }));
    assert.equal(progress.level, 1, label);
    assert.equal(progress.streak, 0, label);
  }
});

test("a miss at level 1 keeps the level at 1, and a miss at level 2 drops it by one", () => {
  const up = normalizeProgress({ level: 2 });
  assert.equal(record(up, outcome({ id: "miss", level: 2, solved: false })).level, 1);
  assert.equal(record(base, outcome({ id: "miss", solved: false })).level, 1);
});

test("a solved but unidentified case does not drop the level", () => {
  const progress = normalizeProgress({ level: 2 });
  const after = record(progress, outcome({ id: "half", level: 2, identified: false, solved: true }));
  assert.equal(after.level, 2);
  assert.equal(after.streak, 0);
});

test("cases from another level do not move the level but still count in the kind stats", () => {
  const progress = normalizeProgress({ level: 2 });
  const after = record(progress, outcome({ id: "old", level: 1, solved: false }));
  assert.equal(after.level, 2);
  assert.deepEqual(after.kinds.atbash, { tried: 1, identified: 1, solved: 0 });
});

test("normalising saved progress clamps the level into 1 to 3 and rejects non-numbers", () => {
  assert.equal(normalizeProgress({ level: 0 }).level, 1);
  assert.equal(normalizeProgress({ level: -5 }).level, 1);
  assert.equal(normalizeProgress({ level: "2" }).level, 1);
  assert.equal(normalizeProgress({ level: 2.9 }).level, 2);
  assert.equal(normalizeProgress({ level: 7 }).level, 3);
  assert.deepEqual(normalizeProgress({ kinds: { caesar: { tried: -1, identified: 2.7, solved: "x" } } }).kinds.caesar, {
    tried: 0, identified: 2, solved: 0,
  });
});

test("the list of counted cases keeps only the newest 200", () => {
  let progress = base;
  for (let i = 0; i < 205; i++) progress = record(progress, outcome({ id: `case-${i}`, solved: false }));
  assert.equal(progress.done.length, 200);
  assert.equal(progress.done[0], "case-5");
  assert.equal(progress.done.at(-1), "case-204");
});
