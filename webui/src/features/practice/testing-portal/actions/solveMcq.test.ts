/**
 * Tests for "Solve an MCQ": the model output schema (reasoning first, then the letter) and the
 * action's input checks (text, option letters, screenshot). No model is called: every case here
 * is rejected before the AI call, so the blocked fetch in the test runner is never reached.
 * Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/practice/testing-portal/actions/solveMcq.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { solverOutput, SOLVER_ORDER_RULE } from "../lib/generation";
import { solveMcqAction } from "./solveMcq";
import type { SolverFormValues } from "../types";

const LONG_REASONING = "The method is safe because it only reads the resource and never changes server state.";

/** A form as the browser sends it. Cast on purpose: the server must cope with any shape. */
function form(overrides: Record<string, unknown> = {}): SolverFormValues {
  return {
    question: "Which HTTP method is safe?",
    context: "",
    option_count: 4,
    options: { A: "POST", B: "GET", C: "PATCH", D: "CONNECT", E: "", F: "" },
    user_choice: "",
    has_image: false,
    ...overrides,
  } as unknown as SolverFormValues;
}

// ---------------------------------------------------------------------------
// Model output schema
// ---------------------------------------------------------------------------

test("solver output: reasoning first, then the correct letter, is the order rule", () => {
  assert.deepEqual(SOLVER_ORDER_RULE, { reasoning: ["reasoning"], numeric: ["correct_option"] });
});

test("solver output: a letter in use with enough reasoning passes", () => {
  const schema = solverOutput(["A", "B", "C", "D"]);
  assert.equal(schema.safeParse({ reasoning: LONG_REASONING, correct_option: "B" }).success, true);
});

test("solver output: a letter the question does not use is rejected (boundary)", () => {
  const schema = solverOutput(["A", "B", "C", "D"]);
  assert.equal(schema.safeParse({ reasoning: LONG_REASONING, correct_option: "E" }).success, false);
  const six = solverOutput(["A", "B", "C", "D", "E", "F"]);
  assert.equal(six.safeParse({ reasoning: LONG_REASONING, correct_option: "F" }).success, true);
  assert.equal(six.safeParse({ reasoning: LONG_REASONING, correct_option: "G" }).success, false);
});

test("solver output: reasoning length limits (boundary: 40 and 3000 characters)", () => {
  const schema = solverOutput(["A", "B"]);
  const cases: [string, number, boolean][] = [
    ["39 characters is too short", 39, false],
    ["40 characters is the minimum", 40, true],
    ["3000 characters is the maximum", 3000, true],
    ["3001 characters is too long", 3001, false],
  ];
  for (const [name, length, expected] of cases) {
    const reasoning = "x".repeat(length);
    assert.equal(schema.safeParse({ reasoning, correct_option: "A" }).success, expected, name);
  }
});

test("solver output: a missing reasoning or letter is rejected (error path)", () => {
  const schema = solverOutput(["A", "B"]);
  assert.equal(schema.safeParse({ correct_option: "A" }).success, false);
  assert.equal(schema.safeParse({ reasoning: LONG_REASONING }).success, false);
});

// ---------------------------------------------------------------------------
// Action input checks (all rejected before any model call)
// ---------------------------------------------------------------------------

test("solve action: no question and no screenshot gives a plain message (empty state)", async () => {
  const result = await solveMcqAction(form({ question: "" }));
  assert.deepEqual(result, { ok: false, error: "Invalid MCQ solver request: Paste or type the question" });
});

test("solve action: a missing option in use is reported by letter (error path)", async () => {
  const result = await solveMcqAction(form({ option_count: 3, options: { A: "one", B: "two", C: "  ", D: "", E: "", F: "" } }));
  assert.deepEqual(result, { ok: false, error: "Invalid MCQ solver request: Option C is required" });
});

test("solve action: a guess outside the options in use is rejected", async () => {
  const result = await solveMcqAction(form({ user_choice: "E" }));
  assert.deepEqual(result, { ok: false, error: "Invalid MCQ solver request: Pick one of the options listed" });
});

const invalidCounts: [string, number][] = [
  ["one option is too few (boundary)", 1],
  ["seven options is too many (boundary)", 7],
];

for (const [name, count] of invalidCounts) {
  test(`solve action: ${name}`, async () => {
    const result = await solveMcqAction(form({ option_count: count }));
    assert.equal(result.ok, false);
  });
}

test("solve action: an option longer than 500 characters is rejected", async () => {
  const result = await solveMcqAction(form({ options: { A: "a".repeat(501), B: "b", C: "", D: "", E: "", F: "" } }));
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /^Invalid MCQ solver request: /);
});

test("solve action: a screenshot flagged but not attached asks for it again", async () => {
  const result = await solveMcqAction(form({ has_image: true, question: "" }), null);
  assert.deepEqual(result, {
    ok: false,
    error: "Attach the screenshot again, or type the question and options.",
  });
});

test("solve action: a non-image file is refused with a plain message", async () => {
  const file = new File(["hello"], "notes.txt", { type: "text/plain" });
  const result = await solveMcqAction(form(), file);
  assert.deepEqual(result, { ok: false, error: "File must be an image." });
});

test("solve action: an image over 8 MB is refused (boundary)", async () => {
  const tooBig = new File([new Uint8Array(8 * 1024 * 1024 + 1)], "shot.png", { type: "image/png" });
  const result = await solveMcqAction(form(), tooBig);
  assert.deepEqual(result, { ok: false, error: "The image is too large. Use an image under 8 MB." });
});
