/**
 * Tests for the Guess Game progress strip and starter questions. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/guess-game/lib/progress.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { GuessGameSession } from "../types";
import { STARTER_QUESTIONS, gameProgress, pickStarterQuestions, triesUsed } from "./progress";

const game = (overrides: Partial<GuessGameSession> = {}): GuessGameSession => ({
  category: "animal",
  difficulty: "easy",
  mystery_item: "Owl",
  fun_fact: "Owls can turn their heads almost all the way round.",
  hints: ["It hunts at night"],
  maxGuesses: 3,
  guesses: [],
  solved: false,
  revealed: false,
  asked: [],
  seen: [],
  log: [],
  ...overrides,
});

test("progress counts tries used and left, questions, and hints", () => {
  const progress = gameProgress(game({ guesses: ["Hawk"], asked: ["Is it a bird?"], hints: ["a", "b"] }));
  assert.deepEqual(progress, { used: 1, max: 3, left: 2, questions: 1, hints: 2 });
});

test("progress never shows negative tries left", () => {
  assert.equal(gameProgress(game({ guesses: ["a", "b", "c", "d"] })).left, 0);
});

test("sessions saved before questions were tracked count zero questions", () => {
  assert.equal(gameProgress(game({ asked: undefined })).questions, 0);
});

test("the tries strip marks the used tries first, one entry per try", () => {
  const progress = gameProgress(game({ guesses: ["a"] }));
  assert.deepEqual(triesUsed(progress), [true, false, false]);
  assert.equal(triesUsed(gameProgress(game())).length, 3);
});

test("starter questions skip the ones already asked, ignoring case and spaces", () => {
  const asked = [" is it ALIVE? "];
  const picks = pickStarterQuestions(asked, STARTER_QUESTIONS.length);
  assert.equal(picks.includes("Is it alive?"), false);
  assert.equal(picks.length, STARTER_QUESTIONS.length - 1);
});

test("starter questions return at most the requested count, in listed order", () => {
  assert.deepEqual(pickStarterQuestions([], 2), [STARTER_QUESTIONS[0], STARTER_QUESTIONS[1]]);
});
