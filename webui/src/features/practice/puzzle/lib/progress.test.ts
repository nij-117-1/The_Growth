import test from "node:test";
import assert from "node:assert/strict";
import { levelRecord, outcomeOf, suggestedLevel } from "./progress";
import type { DifficultyLevel, PuzzleRound } from "../types";

const round = (level: DifficultyLevel, results: boolean[], extra: Partial<PuzzleRound> = {}): PuzzleRound =>
  ({
    settings: { difficulty_level: level },
    attempts: results.map((is_correct) => ({ evaluation: { is_correct } })),
    hints: [],
    ...extra,
  }) as unknown as PuzzleRound;

test("outcomeOf: clean, solved, revealed and open", () => {
  assert.equal(outcomeOf(round("novice", [true])), "clean");
  assert.equal(outcomeOf(round("novice", [false, true])), "solved");
  assert.equal(outcomeOf(round("novice", [true], { hints: ["h"] })), "solved");
  assert.equal(outcomeOf(round("novice", [], { gaveUp: true, revealedSolution: "x" })), "revealed");
  assert.equal(outcomeOf(round("novice", [false])), "open");
});

test("levelRecord counts only that level", () => {
  const rounds = [round("expert", [true]), round("expert", [false]), round("novice", [true])];
  assert.deepEqual(levelRecord(rounds, "expert"), { solved: 1, total: 2 });
});

test("suggestedLevel steps up, holds, steps down, and skips open rounds", () => {
  assert.equal(suggestedLevel([]), "intermediate");
  assert.equal(suggestedLevel([round("novice", [false]), round("intermediate", [true])]), "expert");
  assert.equal(suggestedLevel([round("expert", [false, true])]), "expert");
  assert.equal(suggestedLevel([round("expert", [], { gaveUp: true })]), "intermediate");
  assert.equal(suggestedLevel([round("genius", [true])]), "genius");
  assert.equal(suggestedLevel([round("novice", [], { gaveUp: true })]), "novice");
});
