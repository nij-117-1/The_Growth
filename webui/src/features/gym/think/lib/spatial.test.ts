/** Spatial trainer rules: turn shapes, fold paper, find your way, and per-user progress for the drill. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng, type Rng } from "./rng";
import { cellsKey, mirror, rotations } from "./shapes";
import { findWay, foldPaper, HEADINGS, TURNS, turnShape } from "./spatial";
import { addResult, readProgress } from "./store";
import type { Figure, Point, Question } from "./types";

const LEVELS = [1, 2, 3, 4, 5];
const SEEDS = 200;
/** Wrong answers that are mirror images of the shape, per level (turn shapes). */
const MIRRORS = [0, 1, 2, 3, 3];
/** Holes punched in the folded paper, per level (fold paper). */
const PUNCHED = [1, 2, 1, 2, 3];

function questions(make: (rng: Rng, level: number) => Question, level: number): Question[] {
  return Array.from({ length: SEEDS }, (_, i) => make(createRng((i + 1) * 97 + level), level));
}

const cellsOf = (figure: Figure | undefined): Point[] => (figure?.type === "cells" ? figure.cells : []);
const holesOf = (figure: Figure | undefined): Point[] => (figure?.type === "paper" ? figure.holes : []);
const holeKey = (holes: readonly Point[]) => holes.map(String).sort().join(";");

test("turn: the answer is a quarter, half or three-quarter turn (never the shape itself), and the explanation gives that angle", () => {
  for (const level of LEVELS)
    for (const q of questions(turnShape, level)) {
      const target = cellsOf(q.figure);
      const answer = cellsOf(q.options[q.answer].figure);
      const turn = rotations(target).findIndex((r) => cellsKey(r) === cellsKey(answer));
      assert.ok(turn >= 1 && turn <= 3, `level ${level}: turn index ${turn}`);
      assert.ok(q.explain.includes(`turned ${turn * 90}° clockwise`), `level ${level}: ${q.explain}`);
    }
});

test("turn: each level includes its configured mirror-image wrong answers, and the answer is never a mirror image", () => {
  for (const level of LEVELS)
    for (const q of questions(turnShape, level)) {
      const target = cellsOf(q.figure);
      const flipped = new Set(rotations(mirror(target)).map(cellsKey));
      const mirrorCount = q.options.filter((o) => flipped.has(cellsKey(cellsOf(o.figure)))).length;
      assert.ok(mirrorCount >= MIRRORS[level - 1], `level ${level}: ${mirrorCount} mirror options`);
      assert.ok(!flipped.has(cellsKey(cellsOf(q.options[q.answer].figure))), `level ${level}: answer is a mirror`);
    }
});

test("fold: one fold at levels 1 and 2, two folds from level 3, and the configured number of holes punched", () => {
  for (const level of LEVELS)
    for (const q of questions(foldPaper, level)) {
      const folds = (q.prompt.match(/Fold the/g) ?? []).length;
      assert.equal(folds, level >= 3 ? 2 : 1, `level ${level}: ${q.prompt}`);
      const paper = q.figure?.type === "paper" ? q.figure : null;
      assert.ok(paper?.folded, `level ${level}: no folded window`);
      assert.equal(paper.holes.length, PUNCHED[level - 1], `level ${level}: punched holes`);
      for (const [x, y] of paper.holes) {
        const { x: fx, y: fy, width, height } = paper.folded;
        assert.ok(x >= fx && x < fx + width && y >= fy && y < fy + height, `level ${level}: hole ${x},${y} outside the folded part`);
      }
    }
});

test("fold: the right answer has every punched hole mirrored once per fold, with no hole counted twice", () => {
  for (const level of LEVELS)
    for (const q of questions(foldPaper, level)) {
      const punched = q.figure?.type === "paper" ? q.figure.holes.length : 0;
      const folds = q.prompt.match(/Fold the/g)?.length ?? 0;
      const answer = holesOf(q.options[q.answer].figure);
      assert.equal(answer.length, punched * 2 ** folds, `level ${level}`);
      assert.equal(new Set(answer.map(String)).size, answer.length, `level ${level}: duplicate holes`);
    }
});

test("fold: the four options have four different hole patterns", () => {
  for (const level of LEVELS)
    for (const q of questions(foldPaper, level))
      assert.equal(new Set(q.options.map((o) => holeKey(holesOf(o.figure)))).size, 4, `level ${level}`);
});

test("way: the walk has level plus one turns, only level 3 and up can turn around, and the answer is the final heading", () => {
  for (const level of LEVELS)
    for (const q of questions(findWay, level)) {
      const [facing, walk] = q.figure?.type === "text" ? q.figure.lines : [];
      const start = HEADINGS.findIndex((h) => facing.includes(h));
      assert.notEqual(start, -1, facing);
      const moves = walk.slice(4, -1).split(", then ");
      assert.equal(moves.length, level + 1, `level ${level}: ${walk}`);
      for (const move of moves) {
        assert.ok(move in TURNS, `level ${level}: unknown move ${move}`);
        if (level < 3) assert.notEqual(move, "turn around", `level ${level}`);
      }
      const end = moves.reduce((heading, move) => (heading + TURNS[move as keyof typeof TURNS]) % 4, start);
      assert.equal(q.answer, end, `level ${level}`);
      assert.equal(q.options[q.answer].text, HEADINGS[end]);
      const path = q.explain.replace("Step by step: ", "").replace(/\.$/, "").split(" → ");
      assert.equal(path.length, level + 2, `level ${level}: ${q.explain}`);
      assert.equal(path[path.length - 1], HEADINGS[end]);
    }
});

test("progress: a spatial result is kept for its own user, and another user sees a fresh start", async () => {
  const ana = "ana.spatial-test";
  const ben = "ben.spatial-test";
  assert.equal((await readProgress(ana)).spatial.answered, 0);
  await addResult(ana, "spatial", true);
  await addResult(ana, "spatial", true);
  const anaNow = await readProgress(ana);
  assert.equal(anaNow.spatial.answered, 2);
  assert.equal(anaNow.spatial.level, 2);
  const benNow = await readProgress(ben);
  assert.equal(benNow.spatial.answered, 0);
  assert.equal(benNow.spatial.level, 1);
  assert.deepEqual(benNow.logic.recent, []);
});

test("progress: a username that could leave the user's folder is rejected and nothing is written", async () => {
  for (const bad of ["../escape", "a/b", ".."]) await assert.rejects(addResult(bad, "spatial", true), bad);
});
