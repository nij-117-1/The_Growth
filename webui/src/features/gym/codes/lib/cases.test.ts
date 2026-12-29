/** Checks that a case (ready-made or AI-written) meets the length and word rules, and does not give its message away. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkScene, messageRule, readyScene } from "./cases";
import { CODE_KINDS } from "./ciphers";

test("the message rules differ for first-letter messages: one short word, 4 to 8 letters", () => {
  assert.deepEqual(messageRule("first-letters"), { min: 4, max: 8, words: 1 });
  assert.deepEqual(messageRule("caesar"), { min: 8, max: 30, words: 6 });
});

test("a message is cleaned and accepted when it meets the rules", () => {
  const scene = { sender: "Desk", scene: "A quiet note." };
  const cases: [string, string, string | null][] = [
    ["caesar", "leave  at noon.", "LEAVE AT NOON"],
    ["caesar", "  Ok then.  ", null], // too short: 8 letters needed
    ["caesar", "  Keep it, low!  ", "KEEP IT LOW"], // 9 letters: passes
    ["caesar", "Keep the gate open tonight", "KEEP THE GATE OPEN TONIGHT"],
    ["first-letters", "tunnel", "TUNNEL"],
    ["first-letters", "cat", null], // 3 letters, below the minimum of 4
    ["first-letters", "TWO WORDS", null], // one word only
    ["first-letters", "A VERY LONG WORD", null],
  ];
  for (const [kind, message, expected] of cases) {
    assert.equal(checkScene(kind as (typeof CODE_KINDS)[number], { ...scene, message }), expected, `${kind}: ${message}`);
  }
});

test("invalid input is rejected: digits, symbols inside words, empty text and too many words", () => {
  const scene = { sender: "Desk", scene: "A quiet note." };
  const bad = [
    "MEET AT 9 TONIGHT", // digits are not letters
    "GO-NOW TONIGHT PLEASE", // a hyphen leaves an odd word
    "",
    "       ",
    "ONE TWO THREE FOUR SIX SEVEN EIGHT",
  ];
  for (const message of bad) assert.equal(checkScene("caesar", { ...scene, message }), null, message);
});

test("a message is rejected when a word of four or more letters appears in the sender or scene", () => {
  const message = "MOVE THE CRATES TONIGHT";
  assert.equal(checkScene("caesar", { sender: "Night crates desk", scene: "Quiet.", message }), null);
  assert.equal(checkScene("caesar", { sender: "Desk", scene: "The crates were stacked.", message }), null);
  assert.equal(checkScene("caesar", { sender: "Desk", scene: "Quiet hall.", message }), "MOVE THE CRATES TONIGHT");
});

test("ready-made cases are chosen by a pick number and wrap around the list", () => {
  for (const kind of CODE_KINDS) {
    assert.deepEqual(readyScene(kind, 0), readyScene(kind, 5), `${kind} wraps at 5`);
    assert.ok(readyScene(kind, 1).message.length > 0, kind);
  }
});
