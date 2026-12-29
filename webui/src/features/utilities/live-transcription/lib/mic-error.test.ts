import { test } from "node:test";
import assert from "node:assert/strict";
import { micErrorMessage } from "./mic-error";

const BLOCKED = "Microphone access is blocked.";
const GENERIC = "Could not start the microphone. Reload the page and try again.";

test("table: each browser error name gets its plain explanation", () => {
  const cases: Array<[string, string | RegExp]> = [
    ["NotAllowedError", BLOCKED],
    ["SecurityError", BLOCKED],
    ["NotFoundError", "No microphone was found."],
    ["NotReadableError", "Another app may be using it."],
    ["AbortError", "Another app may be using it."],
    ["SomethingElse", GENERIC],
  ];
  for (const [name, expected] of cases) {
    const message = micErrorMessage(new DOMException("x", name));
    if (expected instanceof RegExp) assert.match(message, expected, name);
    else assert.ok(message.includes(expected), name);
  }
});

test("boundary: a plain Error with a matching name is not a DOM error, so it gets the generic message", () => {
  const fake = Object.assign(new Error("denied"), { name: "NotAllowedError" });
  assert.equal(micErrorMessage(fake), GENERIC);
});

test("invalid input: non-error values get the generic message", () => {
  for (const value of [null, undefined, "NotAllowedError", 42]) {
    assert.equal(micErrorMessage(value), GENERIC, String(value));
  }
});
