// Checks the Guess Game server actions that fail on input before any model call: the readable
// validation message must come back, never the generic fallback. The model is never called here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { askAction, guessAction, hintAction, startGameAction } from "./index";
import { GENERIC_ACTION_ERROR } from "@/lib/action-result";

const GUESS = { mystery_item: "The Matrix", category: "movie", difficulty: "easy" as const };

test("guessAction: a guess over 200 characters is refused with the readable limit message", async () => {
  const result = await guessAction({ ...GUESS, guess: "x".repeat(201) });
  assert.deepEqual(result, { ok: false, error: "Keep it under 200 characters" });
});

test("guessAction: an empty guess and an unknown difficulty are refused before any model call", async () => {
  const empty = await guessAction({ ...GUESS, guess: "" });
  assert.equal(empty.ok, false);
  assert.notEqual(empty.ok === false ? empty.error : "", GENERIC_ACTION_ERROR);

  const badLevel = await guessAction({ ...GUESS, difficulty: "impossible" as never, guess: "matrix" });
  assert.equal(badLevel.ok, false);
  assert.match(badLevel.ok === false ? badLevel.error : "", /^Invalid option/);
});

test("askAction: a blank question is refused and a long one gets the readable limit message", async () => {
  const blank = await askAction({ mystery_item: "The Matrix", category: "movie", question: "   " });
  assert.equal(blank.ok, false);
  assert.notEqual(blank.ok === false ? blank.error : "", GENERIC_ACTION_ERROR);

  const long = await askAction({ mystery_item: "The Matrix", category: "movie", question: "q".repeat(201) });
  assert.deepEqual(long, { ok: false, error: "Keep it under 200 characters" });
});

test("hintAction: a hint request without a hidden item is refused", async () => {
  const result = await hintAction({ mystery_item: "", category: "movie", previous_hints: [] });
  assert.equal(result.ok, false);
  assert.notEqual(result.ok === false ? result.error : "", GENERIC_ACTION_ERROR);
});

test("startGameAction: a blank category gets the readable message", async () => {
  const result = await startGameAction({ category: "   ", difficulty: "random", vocabulary_theme: "" });
  assert.deepEqual(result, { ok: false, error: "Choose or enter a category" });
});

test("startGameAction: an unknown difficulty is refused as an invalid start request", async () => {
  const result = await startGameAction({ category: "movie", difficulty: "impossible" as never, vocabulary_theme: "" });
  assert.equal(result.ok, false);
  const error = result.ok === false ? result.error : "";
  assert.ok(error.length > 0);
  assert.notEqual(error, GENERIC_ACTION_ERROR);
});
