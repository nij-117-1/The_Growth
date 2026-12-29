/** Checks the Focus and Memory drill: digit span per level, typed-answer matching, digit and pattern questions, and spot-the-letter counts. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkDigits, cleanDigits, digitSpan, digits, pattern, spot } from "./focus";
import { createRng } from "./rng";
import type { Point, Question } from "./types";

const seeds = Array.from({ length: 200 }, (_, i) => i + 1);
const marksOf = (q: Question) => (q.study?.figure.type === "grid" ? q.study.figure.marks : []);
const setOf = (points: readonly Point[]) => points.map(String).sort().join(";");

test("digit span: each level shows its own count, and out-of-range levels are clamped", () => {
  const table: [level: number, span: number][] = [
    [1, 4], [2, 6], [3, 8], [4, 7], [5, 9],
    [0, 4], [-3, 4], [6, 9], [99, 9],
  ];
  for (const [level, span] of table) assert.equal(digitSpan(level), span, `level ${level}`);
});

test("typed answers: spaces, commas, dots and dashes are ignored, anything else is not", () => {
  const table: [input: string, expected: string, cleaned: string][] = [
    ["1 2 3", "123", "123"],
    [" 12-3,4.5 ", "12345", "12345"],
    ["a1 b", "a1b", "a1b"],
    ["", "", ""],
  ];
  for (const [input, expected, cleaned] of table) {
    assert.equal(cleanDigits(input), cleaned, input);
    assert.equal(checkDigits(input, expected), true, input);
  }
});

test("typed answers: a wrong, short, long or reordered entry is rejected", () => {
  const table: [input: string, expected: string][] = [
    ["7", "07"],
    ["12354", "12345"],
    ["123456", "12345"],
    ["5 4 3 2 1", "12345"],
    ["", "1"],
  ];
  for (const [input, expected] of table) assert.equal(checkDigits(input, expected), false, `${input} vs ${expected}`);
});

test("digit questions: levels 1 to 3 ask forwards, levels 4 and 5 ask in reverse", () => {
  for (const level of [1, 2, 3, 4, 5]) {
    for (const seed of seeds) {
      const q = digits(createRng(seed), level);
      const shown = q.study?.figure.type === "text" ? q.study.figure.lines[0].split(" ") : [];
      const reversed = level >= 4;
      assert.equal(shown.length, digitSpan(level), `level ${level} seed ${seed}`);
      assert.ok(shown.every((d) => /^\d$/.test(d)), `level ${level} seed ${seed}`);
      assert.equal(q.recall, (reversed ? [...shown].reverse() : shown).join(""), `level ${level} seed ${seed}`);
      assert.equal(q.prompt.includes("reverse"), reversed, `level ${level} seed ${seed}`);
      assert.equal(q.options.length, 0, "typed recall has no options");
    }
  }
});

test("digit questions: study time grows with the number of digits, and a seed gives the same question", () => {
  const short = digits(createRng(3), 1);
  const long = digits(createRng(3), 5);
  assert.equal(short.study?.ms, 1000 + 4 * 500);
  assert.equal(long.study?.ms, 1000 + 9 * 500);
  assert.deepEqual(digits(createRng(42), 3), digits(createRng(42), 3));
});

test("pattern questions: size and number of marks follow the level, and the answer is the shown pattern", () => {
  for (const level of [1, 2, 3, 4, 5]) {
    const size = level >= 3 ? 4 : 3;
    for (const seed of seeds) {
      const q = pattern(createRng(seed), level);
      const marks = marksOf(q);
      const label = `level ${level} seed ${seed}`;
      assert.equal(q.study?.figure.type === "grid" ? q.study.figure.size : 0, size, label);
      assert.equal(marks.length, level + 2, label);
      assert.equal(new Set(marks.map(String)).size, marks.length, label);
      assert.ok(marks.every(([x, y]) => x >= 0 && y >= 0 && x < size && y < size), label);
      assert.equal(q.options.length, 4, label);
      assert.equal(new Set(q.options.map((o) => JSON.stringify(o.figure))).size, 4, label);
      const chosen = q.options[q.answer]!.figure;
      assert.equal(chosen?.type, "grid", label);
      assert.equal(setOf(chosen.type === "grid" ? chosen.marks : []), setOf(marks), label);
    }
  }
});

test("pattern questions: each wrong option differs from the shown pattern by one moved square", () => {
  for (const seed of seeds) {
    const q = pattern(createRng(seed), 2);
    const shown = new Set(marksOf(q).map(String));
    q.options.forEach((option, i) => {
      if (i === q.answer) return;
      const marks = option.figure?.type === "grid" ? option.figure.marks : [];
      const kept = marks.filter((m) => shown.has(String(m))).length;
      assert.equal(kept, marks.length - 1, `seed ${seed} option ${i}`);
    });
  }
});

test("spot questions: the printed count matches the answer, and the grid has level + 2 rows of 8", () => {
  for (const level of [1, 2, 3, 4, 5]) {
    for (const seed of seeds) {
      const q = spot(createRng(seed), level);
      const label = `level ${level} seed ${seed}`;
      const target = q.prompt.match(/“(.)”/)![1];
      const lines = q.figure?.type === "text" ? q.figure.lines : [];
      assert.equal(lines.length, level + 2, label);
      assert.ok(lines.every((line) => line.split(" ").length === 8), label);
      const count = lines.join(" ").split(" ").filter((c) => c === target).length;
      assert.equal(Number(q.options[q.answer]!.text), count, label);
      assert.ok(count >= 3 && count <= 4 + level * 2, label);
      assert.ok(q.options.every((o) => Number(o.text) >= 0), label);
    }
  }
});
