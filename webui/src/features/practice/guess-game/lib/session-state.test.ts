/**
 * Tests for the Guess Game state rules and the start form. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/guess-game/lib/session-state.test.ts')"
 * The game lives in the browser (localStorage), not on the server, so there is no per-skill record to scope.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { GameStartFormSchema, type GuessGameSession } from "../types";
import { gameSummary, isGameOver } from "./game-state";

const game = (overrides: Partial<GuessGameSession> = {}): GuessGameSession => ({
  category: "movie",
  difficulty: "easy",
  mystery_item: "The Matrix",
  fun_fact: "It was shot in Sydney.",
  hints: ["A science fiction film"],
  maxGuesses: 3,
  guesses: [],
  solved: false,
  revealed: false,
  asked: [],
  seen: [],
  log: [],
  ...overrides,
});

test("a new game is in play with its first hint and no tries used", () => {
  assert.equal(isGameOver(game()), false);
  assert.equal(gameSummary(game()), "0 guesses · 0 questions · 1 hint");
});

test("a game ends when it is solved, revealed, or out of guesses", () => {
  assert.equal(isGameOver(game({ solved: true })), true);
  assert.equal(isGameOver(game({ revealed: true })), true);
  assert.equal(isGameOver(game({ guesses: ["a", "b"] })), false);
  assert.equal(isGameOver(game({ guesses: ["a", "b", "c"] })), true);
});

test("the summary counts tries, questions, and hints with the right plurals", () => {
  assert.equal(
    gameSummary(game({ guesses: ["a"], asked: ["Is it old?", "Is it a film?"], hints: ["h1", "h2", "h3"] })),
    "1 guess · 2 questions · 3 hints",
  );
});

test("sessions saved before questions were tracked still summarise", () => {
  assert.equal(gameSummary(game({ asked: undefined })), "0 guesses · 0 questions · 1 hint");
});

test("the start form defaults to random choices when nothing is picked", () => {
  const parsed = GameStartFormSchema.parse({});
  assert.deepEqual(parsed, { category: "random", difficulty: "random", vocabulary_theme: "" });
});

test("the start form rejects a blank category and an unknown difficulty with a readable message", () => {
  const blank = GameStartFormSchema.safeParse({ category: "   " });
  assert.equal(blank.success, false);
  assert.equal(blank.success ? "" : blank.error.issues[0]?.message, "Choose or enter a category");

  assert.equal(GameStartFormSchema.safeParse({ difficulty: "impossible" }).success, false);
});
