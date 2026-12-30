import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_MESSAGE } from "./schemas";
import { suggestedLine } from "./retry";

test("the suggested line is the coach's line, trimmed", () => {
  assert.equal(suggestedLine({ better_line: "  The demo worked because you stayed late.  " }), "The demo worked because you stayed late.");
});

test("the suggested line never exceeds what the chat accepts", () => {
  const long = "a".repeat(MAX_MESSAGE + 50);
  assert.equal(suggestedLine({ better_line: long }).length, MAX_MESSAGE);
});
