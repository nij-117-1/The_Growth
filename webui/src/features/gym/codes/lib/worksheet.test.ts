/** Checks the worksheet: each kind of intercept splits into the right symbols and reads back as filled. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { encrypt } from "./ciphers";
import { distinctSymbols, readSheet, symbolsOf } from "./worksheet";

const plaintext = "HOLD THE DOOR";

test("letters, numbers, morse and grid pairs give one blank per symbol", () => {
  for (const kind of ["caesar", "atbash", "numbers", "morse", "polybius"] as const) {
    const words = symbolsOf(encrypt({ kind, plaintext, shift: kind === "caesar" ? 3 : 0 }));
    assert.ok(words, kind);
    assert.deepEqual(words.map((word) => word.length), [4, 3, 4], kind);
    const key = Object.fromEntries(words.flat().map((symbol, i) => [symbol, plaintext.replaceAll(" ", "")[i]]));
    assert.equal(readSheet(words, key), plaintext, kind);
  }
});

test("an unfilled symbol reads as a blank and repeats share one blank", () => {
  const words = symbolsOf("8-15-15")!;
  assert.deepEqual(distinctSymbols(words), ["8", "15"]);
  assert.equal(readSheet(words, { 15: "O" }), "_OO");
});

test("a message of several lines has no sheet", () => {
  assert.equal(symbolsOf(encrypt({ kind: "first-letters", plaintext: "ABORT", shift: 0 })), null);
});
