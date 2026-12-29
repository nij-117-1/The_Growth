/** Number Sense (/think/numbers): the question rules for mental maths and estimates, the option builder, and per-user storage. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { choose, numberOptions } from "./options";
import { roughly, estimate, mentalMaths } from "./number";
import { createRng } from "./rng";
import type { Question } from "./types";
import { addResult, readProgress } from "./store";

const sumLine = (q: Question) => (q.figure?.type === "text" ? q.figure.lines[0] : "");
const optionValues = (q: Question) => q.options.map((o) => Number(o.text!.replaceAll(",", "")));
const answerValue = (q: Question) => Number(q.options[q.answer].text);

test("mental maths: the explained result is the right option, at every level", () => {
  for (let level = 1; level <= 5; level++)
    for (let seed = 1; seed <= 300; seed++) {
      const q = mentalMaths(createRng(seed * 13 + level), level);
      const line = sumLine(q);
      const explained = Number(q.explain.match(/ = (-?\d+)\./)![1]);
      assert.equal(q.kind, "maths");
      assert.equal(answerValue(q), explained, `${line} level ${level}`);
      assert.ok(q.options.every((o) => Number(o.text) >= 0), `${line} level ${level}`);
    }
});

test("mental maths: each level stays in its own range", () => {
  const cases: [level: number, pattern: RegExp, check: (m: RegExpMatchArray) => boolean][] = [
    [1, /^(\d+) \+ (\d+)$/, (m) => +m[1] >= 12 && +m[1] <= 49 && +m[2] >= 11 && +m[2] <= 39],
    [2, /^(\d+) [+−] (\d+)$/, (m) => +m[1] >= 35 && +m[1] <= 99 && +m[2] >= 11 && +m[2] < +m[1]],
    [3, /^(\d+) × (\d+)$/, (m) => +m[1] >= 13 && +m[1] <= 49 && +m[2] >= 3 && +m[2] <= 9],
    [4, /^(\d+)% of (\d+)$/, (m) => [10, 20, 25, 50].includes(+m[1]) && +m[2] % 20 === 0],
    [5, /^(\d+)% of (\d+)$/, (m) => [5, 15, 35, 45].includes(+m[1]) && +m[2] % 20 === 0],
  ];
  for (const [level, pattern, check] of cases)
    for (let seed = 1; seed <= 300; seed++) {
      const line = sumLine(mentalMaths(createRng(seed), level));
      const m = line.match(pattern);
      assert.ok(m && check(m), `level ${level}: ${line}`);
    }
});

test("mental maths: subtraction at level 2 never goes below zero", () => {
  for (let seed = 1; seed <= 300; seed++) {
    const q = mentalMaths(createRng(seed), 2);
    if (sumLine(q).includes("−")) assert.ok(answerValue(q) >= 1, sumLine(q));
  }
});

test("estimate: rounds to two leading digits and the right option is the closest", () => {
  const table: [number, number][] = [
    [0, 0], [1, 1], [1.23, 1.2], [14.9, 15], [99, 99], [123, 120], [1234, 1200], [9999, 10000], [0.0456, 0.046],
  ];
  for (const [input, expected] of table) assert.equal(roughly(input), expected, String(input));
});

test("estimate: the answer is the closest of the options to the exact product", () => {
  for (let level = 1; level <= 5; level++)
    for (let seed = 1; seed <= 300; seed++) {
      const q = estimate(createRng(seed * 7 + level), level);
      const [a, b] = sumLine(q).split(" × ").map(Number);
      const exact = a * b;
      const gaps = optionValues(q).map((v) => Math.abs(v - exact));
      assert.equal(q.options.length, 4);
      assert.equal(gaps[q.answer], Math.min(...gaps), `${sumLine(q)} level ${level}`);
      assert.ok(q.explain.includes(exact.toLocaleString("en-US")), q.explain);
    }
});

test("options: the correct one is kept, wrong ones are distinct, and the answer index points at it", () => {
  const rng = createRng(5);
  for (const correct of [0, 1, 2, 7, 23, 480]) {
    const { list, answer } = choose(rng, correct, [correct, correct, correct + 1, correct + 2, correct + 3, correct + 4], String);
    assert.equal(list.length, 4, String(correct));
    assert.equal(list[answer], correct, String(correct));
    assert.equal(new Set(list.map(String)).size, 4, String(correct));
  }
});

test("options: a short wrong list gives a short option list instead of a duplicate", () => {
  const { list, answer } = choose(createRng(1), 3, [3, 3], String);
  assert.deepEqual(list, [3]);
  assert.equal(answer, 0);
});

test("numberOptions: never offers a negative number, even when the answer is near zero", () => {
  for (let seed = 1; seed <= 200; seed++)
    for (const correct of [0, 1, 2, 3]) {
      const { options, answer } = numberOptions(createRng(seed), correct);
      assert.ok(options.every((o) => Number(o.text) >= 0), `${correct} seed ${seed}`);
      assert.equal(Number(options[answer].text), correct);
    }
});

test("store: each user's Number Sense results are their own", async () => {
  // DATA_DIR is already a temp folder set by the test runner.
  const alice = "alice_example";
  const bob = "bob_example";
  await addResult(alice, "number", true, { kind: "maths", ms: 4000 });
  await addResult(alice, "number", true);
  await addResult(bob, "number", false);

  const a = await readProgress(alice);
  const b = await readProgress(bob);
  assert.equal(a.number.answered, 2);
  assert.equal(a.number.level, 2);
  assert.deepEqual(a.number.times, { maths: [4000] });
  assert.equal(b.number.answered, 1);
  assert.equal(b.number.level, 1);
  assert.deepEqual(b.number.times, {});
  assert.deepEqual((await readProgress("carol_example")).number.recent, []);
});

test("store: a bad username is refused and does not write anything", async () => {
  await assert.rejects(addResult("../escape", "number", true));
  await assert.rejects(readProgress(""));
});
