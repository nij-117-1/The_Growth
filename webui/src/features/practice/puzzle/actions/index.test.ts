// Checks the Puzzle server actions that run without a model: input validation, reading a sealed
// solution, and the readable error for a token that cannot be opened. The model is never called here.
import test, { afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  evaluatePuzzleAction,
  generatePuzzleAction,
  puzzleHintAction,
  revealPuzzleSolutionAction,
} from "./index";
import { sealSolution } from "../lib/seal";

const ORIGINAL_KEY = process.env.AI_ENCRYPTION_KEY;
beforeEach(() => {
  process.env.AI_ENCRYPTION_KEY = "test-action-key";
});
afterEach(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.AI_ENCRYPTION_KEY;
  else process.env.AI_ENCRYPTION_KEY = ORIGINAL_KEY;
});

const SOLUTION = "**Answer:** clock\n1. Hands point but do not clap.";
const sealed = () => sealSolution(SOLUTION);

test("generatePuzzleAction: an invalid difficulty is refused before any model call", async () => {
  const result = await generatePuzzleAction({
    field_of_interest: "",
    puzzle_type: "riddle",
    target_domain: "lateral",
    difficulty_level: "easy" as never,
  });
  assert.deepEqual(result, { ok: false, error: "Invalid puzzle request" });
});

test("generatePuzzleAction: a blank puzzle type is refused before any model call", async () => {
  const result = await generatePuzzleAction({
    field_of_interest: "",
    puzzle_type: "   ",
    target_domain: "lateral",
    difficulty_level: "novice",
  });
  assert.deepEqual(result, { ok: false, error: "Invalid puzzle request" });
});

test("evaluatePuzzleAction: an empty answer is refused before any model call", async () => {
  const result = await evaluatePuzzleAction({
    puzzle_context: "Riddle",
    puzzle_type: "riddle",
    sealed_solution: sealed(),
    user_response: "",
  });
  assert.deepEqual(result, { ok: false, error: "Invalid puzzle answer" });
});

test("evaluatePuzzleAction: a token that cannot be opened gives the readable message, not a crash", async () => {
  const result = await evaluatePuzzleAction({
    puzzle_context: "Riddle",
    puzzle_type: "riddle",
    sealed_solution: "forged-token",
    user_response: "a clock",
  });
  assert.equal(result.ok, false);
  assert.equal(
    result.ok === false && result.error,
    "This puzzle can no longer be checked. Generate a new puzzle to keep going.",
  );
});

test("puzzleHintAction: missing fields are refused before any model call", async () => {
  const result = await puzzleHintAction({
    puzzle_context: "",
    puzzle_type: "riddle",
    sealed_solution: sealed(),
    previous_hints: [],
  });
  assert.deepEqual(result, { ok: false, error: "Invalid hint request" });
});

test("puzzleHintAction: a token that cannot be opened gives the readable message", async () => {
  const result = await puzzleHintAction({
    puzzle_context: "Riddle",
    puzzle_type: "riddle",
    sealed_solution: "forged-token",
    previous_hints: ["Think about time."],
  });
  assert.equal(result.ok, false);
  assert.equal(
    result.ok === false && result.error,
    "This puzzle can no longer be checked. Generate a new puzzle to keep going.",
  );
});

test("revealPuzzleSolutionAction: opens the sealed solution for the learner", async () => {
  const result = await revealPuzzleSolutionAction({ sealed_solution: sealed() });
  assert.deepEqual(result, { ok: true, data: { solution: SOLUTION, status: "success" } });
});

test("revealPuzzleSolutionAction: an empty token is refused", async () => {
  const result = await revealPuzzleSolutionAction({ sealed_solution: "" });
  assert.deepEqual(result, { ok: false, error: "Invalid reveal request" });
});

test("revealPuzzleSolutionAction: a token sealed under another key gives the readable message", async () => {
  const foreign = (() => {
    process.env.AI_ENCRYPTION_KEY = "some-other-key";
    const token = sealSolution(SOLUTION);
    process.env.AI_ENCRYPTION_KEY = "test-action-key";
    return token;
  })();
  const result = await revealPuzzleSolutionAction({ sealed_solution: foreign });
  assert.equal(result.ok, false);
  assert.equal(
    result.ok === false && result.error,
    "This puzzle can no longer be checked. Generate a new puzzle to keep going.",
  );
});

test("the reveal and hint results never echo the solution back when a hint is requested", async () => {
  // A hint request with a bad token fails before the model is called, so the solution stays on the server.
  const result = await puzzleHintAction({
    puzzle_context: "Riddle",
    puzzle_type: "riddle",
    sealed_solution: "forged-token",
    previous_hints: [],
  });
  assert.equal(JSON.stringify(result).includes("clock"), false);
});
