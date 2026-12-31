import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluate, formatNumber, namesIn, placeholdersIn, render } from "./expr";

test("arithmetic follows the usual order, with ^ binding tighter than unary minus", () => {
  assert.equal(evaluate("2+3*4", {}), 14);
  assert.equal(evaluate("(2+3)*4", {}), 20);
  assert.equal(evaluate("2^3^2", {}), 512);
  assert.equal(evaluate("-2^2", {}), -4);
  assert.equal(evaluate("10 − 4 × 2", {}), 2);
});

test("names come from the environment, and unknown names are refused", () => {
  assert.equal(evaluate("a*b+1", { a: 3, b: 4 }), 13);
  assert.throws(() => evaluate("a*c", { a: 3 }), /unknown name "c"/);
});

test("division by zero, bad syntax and code-like text are refused", () => {
  assert.throws(() => evaluate("1/0", {}), /division by zero/);
  assert.throws(() => evaluate("2+", {}), /unexpected end/);
  assert.throws(() => evaluate("process.exit()", {}), /bad number|unexpected/);
  assert.throws(() => evaluate("alert(1)", {}), /unexpected/);
  assert.throws(() => evaluate("x".repeat(200), {}), /too long/);
});

test("names used and placeholders are listed", () => {
  assert.deepEqual(namesIn("a*b+a").sort(), ["a", "b"]);
  assert.deepEqual(placeholdersIn("Tens {t}, then {t*(t+1)} and {n}"), ["t", "t*(t+1)", "n"]);
});

test("numbers print whole when whole, and to 4 places otherwise", () => {
  assert.equal(formatNumber(4225), "4225");
  assert.equal(formatNumber(1 / 3), "0.3333");
  assert.equal(formatNumber(2.5), "2.5");
});

test("templates fill in values and keep text outside the braces", () => {
  assert.equal(render("What is {n} squared? ({t+1})", { n: 65, t: 6 }), "What is 65 squared? (7)");
});
