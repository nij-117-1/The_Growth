import { test } from "node:test";
import assert from "node:assert/strict";
import { buildQuestion, DRILLS, GENERATORS, type DrillId } from "./drills";
import { checkDigits, digits, digitSpan } from "./focus";
import { levelsOf, normalizeProgress, record } from "./progress";
import { median, speedRows, type Answered } from "./speed";
import { createRng } from "./rng";
import { cellsKey, mirror, rotations } from "./shapes";
import { HEADINGS, TURNS, unfold, type Fold } from "./spatial";
import { SKILLS, type Option, type Point, type Question } from "./types";

const lines = (q: Question) => (q.figure?.type === "text" ? q.figure.lines : []);
const key = (o: Option) => o.text ?? JSON.stringify(o.figure);
const set = (points: readonly Point[]) => points.map(String).sort().join(";");

/** Works out which options are right from the question alone, not from `answer`. */
function solve(q: Question): number[] {
  const where = (match: (o: Option, i: number) => boolean) => q.options.flatMap((o, i) => (match(o, i) ? [i] : []));
  if (q.kind === "maths" || q.kind === "estimate") {
    const [, a, op, b] = lines(q)[0].match(/^(\d+)(% of| [+−×]) ?(\d+)$/)!;
    const x = Number(a);
    const y = Number(b);
    const value = op === "% of" ? (x * y) / 100 : op === " +" ? x + y : op === " −" ? x - y : x * y;
    if (q.kind === "maths") return where((o) => Number(o.text) === value);
    const gaps = q.options.map((o) => Math.abs(Number(o.text!.replaceAll(",", "")) - value));
    return where((_, i) => gaps[i] === Math.min(...gaps));
  }
  if (q.kind === "sequence") {
    const n = lines(q)[0].split(", ").slice(0, -1).map(Number);
    const last = n[n.length - 1];
    const d = n.slice(1).map((v, i) => v - n[i]);
    let next: number;
    if (d.every((v) => v === d[0])) next = last + d[0];
    else if (n.slice(1).every((v, i) => v / n[i] === n[1] / n[0])) next = last * (n[1] / n[0]);
    else if (d.every((v, i) => i < 2 || v === d[i - 2])) next = last + d[d.length - 2];
    else if (d.every((v, i) => !i || v - d[i - 1] === 2)) next = last + d[d.length - 1] + 2;
    else next = n[n.length - 2] + (n[n.length - 2] - n[n.length - 4]);
    return where((o) => Number(o.text) === next);
  }
  if (q.kind === "deduction") {
    const above = lines(q).map((line) => {
      const [, a, word, b] = line.match(/^(\w+) is (\w+) than (\w+)\.$/)!;
      return ["taller", "older", "faster"].includes(word) ? [a, b] : [b, a];
    });
    const names = [...new Set(above.flat())];
    const under = (name: string): number => above.filter(([a]) => a === name).reduce((s, [, b]) => s + 1 + under(b), 0);
    const order = [...names].sort((a, b) => under(b) - under(a));
    const low = /shortest|youngest|slowest/.test(q.prompt);
    const second = q.prompt.includes("second");
    const list = low ? [...order].reverse() : order;
    return where((o) => o.text === list[second ? 1 : 0]);
  }
  if (q.kind === "matrix") {
    assert.equal(q.figure?.type, "matrix");
    const tiles = q.figure.type === "matrix" ? q.figure.tiles : [];
    // Each attribute is constant along rows/columns or is a full set of three; find the one that fits.
    const expected = (["shape", "count", "fill"] as const).map((attr) => {
      const r = [String(tiles[6]![attr]), String(tiles[7]![attr])];
      const c = [String(tiles[2]![attr]), String(tiles[5]![attr])];
      if (r[0] === r[1]) return r[0];
      if (c[0] === c[1]) return c[0];
      const all = [...new Set(tiles.slice(0, 3).map((t) => String(t![attr])))];
      return all.find((v) => !r.includes(v))!;
    });
    return where((o) => {
      const t = o.figure?.type === "tile" ? o.figure.tile : null;
      return !!t && `${t.shape},${t.count},${t.fill}` === expected.join();
    });
  }
  if (q.kind === "turn") {
    const target = q.figure?.type === "cells" ? q.figure.cells : [];
    const turns = new Set(rotations(target).map(cellsKey));
    assert.ok(!turns.has(cellsKey(mirror(target))));
    return where((o) => o.figure?.type === "cells" && turns.has(cellsKey(o.figure.cells)));
  }
  if (q.kind === "fold") {
    const figure = q.figure?.type === "paper" ? q.figure : null;
    const names: Record<string, Fold> = { "right half": "left", "left half": "right", "bottom half": "top", "top half": "bottom" };
    const folds = [...q.prompt.matchAll(/Fold the (\w+ half)/g)].map((m) => names[m[1]]);
    const expected = set(unfold(figure!.holes, folds));
    return where((o) => o.figure?.type === "paper" && set(o.figure.holes) === expected);
  }
  if (q.kind === "way") {
    const [facing, moves] = lines(q);
    let heading = HEADINGS.findIndex((h) => facing.includes(h));
    for (const move of moves.slice(4, -1).split(", then ")) heading = (heading + TURNS[move as keyof typeof TURNS]) % 4;
    return where((o) => o.text === HEADINGS[heading]);
  }
  if (q.kind === "pattern") {
    const marks = q.study!.figure.type === "grid" ? set(q.study!.figure.marks) : "";
    return where((o) => o.figure?.type === "grid" && set(o.figure.marks) === marks);
  }
  const target = q.prompt.match(/“(.)”/)![1];
  const count = lines(q).join(" ").split(" ").filter((c) => c === target).length;
  return where((o) => Number(o.text) === count);
}

test("every question has exactly one correct option, at every level", () => {
  for (const skill of SKILLS)
    for (const make of GENERATORS[skill])
      for (let level = 1; level <= 5; level++)
        for (let seed = 1; seed <= 400; seed++) {
          const q = make(createRng(seed * 31 + level), level);
          const label = `${q.kind} level ${level} seed ${seed}`;
          if (q.kind === "digits") {
            const seen = q.study!.figure.type === "text" ? q.study!.figure.lines[0].split(" ") : [];
            const target = (q.prompt.includes("reverse") ? seen.reverse() : seen).join("");
            assert.equal(q.recall, target, label);
            assert.equal(q.options.length, 0, label);
            continue;
          }
          // A three-person deduction has only three possible answers.
          const count = q.kind === "deduction" && lines(q).length === 2 ? 3 : 4;
          assert.equal(q.options.length, count, label);
          assert.equal(new Set(q.options.map(key)).size, count, label);
          assert.deepEqual(solve(q), [q.answer], label);
        }
});

test("the same seed gives the same question, and Daily Mix covers every skill", () => {
  const levels = levelsOf(normalizeProgress(null));
  for (const drill of Object.keys(DRILLS) as DrillId[])
    assert.deepEqual(buildQuestion(drill, 42, 3, levels), buildQuestion(drill, 42, 3, levels));
  const skills = Array.from({ length: DRILLS.daily.length }, (_, i) => buildQuestion("daily", 9, i, levels).skill);
  assert.deepEqual(new Set(skills), new Set(SKILLS));
});

test("levels move up after two right, down after one wrong, within 1 to 5", () => {
  let p = normalizeProgress({ logic: { level: 99, recent: ["x", true] } });
  assert.equal(p.logic.level, 5);
  assert.deepEqual(p.logic.recent, [true]);
  p = record(p, "number", true);
  assert.equal(p.number.level, 1);
  p = record(p, "number", true);
  assert.equal(p.number.level, 2);
  p = record(p, "number", false);
  assert.equal(p.number.level, 1);
  p = record(p, "number", false);
  assert.equal(p.number.level, 1);
  assert.equal(p.number.answered, 4);
});

test("digit span grows past 8 and typed answers ignore grouping", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(digitSpan), [4, 6, 8, 7, 9]);
  assert.equal(digits(createRng(1), 5).recall!.length, 9);
  assert.ok(checkDigits(" 12 3-4,5 ", "12345"));
  assert.ok(checkDigits("007", "007"));
  assert.ok(!checkDigits("7", "007"));
  assert.ok(!checkDigits("12354", "12345"));
  assert.ok(!checkDigits("", "1"));
});

test("old progress loads, and only right Timed mode answers keep a time", () => {
  let p = normalizeProgress({ number: { level: 2, streak: 1, answered: 4, recent: [true] } });
  assert.equal(p.number.level, 2);
  assert.deepEqual(p.number.times, {});
  p = record(p, "number", true, { kind: "maths", ms: 4000 });
  p = record(p, "number", false, { kind: "maths", ms: 100 });
  p = record(p, "number", true);
  assert.deepEqual(p.number.times, { maths: [4000] });
  const loaded = normalizeProgress({ number: { times: { maths: [-1, 0, "5", 2000, 1e12], other: [1] } } });
  assert.deepEqual(loaded.number.times, { maths: [2000] });
});

test("speed rows give accuracy, the median of right answers, and the usual once there is enough", () => {
  assert.equal(median([]), null);
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 2, 3]), 2.5);
  const before = normalizeProgress({ number: { times: { maths: [5000, 6000, 7000], estimate: [3000] } } });
  const answer = (kind: Answered["kind"], correct: boolean, ms: number): Answered => ({ skill: "number", kind, correct, ms });
  assert.deepEqual(
    speedRows([answer("maths", true, 2000), answer("maths", false, 500), answer("maths", true, 4000), answer("estimate", false, 900), answer("sequence", true, 1)], before),
    [
      { kind: "maths", right: 2, total: 3, medianMs: 3000, usualMs: 6000 },
      { kind: "estimate", right: 0, total: 1, medianMs: null, usualMs: null },
    ],
  );
});
